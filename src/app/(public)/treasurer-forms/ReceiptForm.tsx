"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import ReceiptInput from "./ReceiptInput";
import SignaturePad from "./SignaturePad";
import {
	ACCOUNTS,
	COST_CENTRES,
	OVER_LIMIT_KR,
	accountLabel,
	costCentreLabel,
} from "./constants";
import {
	Field,
	type Payee,
	PayeeFields,
	Section,
	emptyPayee,
	payeePdfFields,
} from "./fields";
import { buildFilename, formatKr, parseAmount, todayIso } from "./format";
import {
	MAX_AREA_LINES,
	type PdfGroup,
	type PdfImage,
	buildReceiptPdf,
	receiptAreaLineCount,
} from "./pdf";

/**
 * "card": bought with the guild's card (sektionskortsblankett).
 * "expense": paid out of pocket, to be reimbursed (utläggsblankett).
 */
export type ReceiptFormVariant = "card" | "expense";

/** PDF texts per variant. Always Swedish, since the PDF goes to the treasurer. */
const PDF_TEXT = {
	card: {
		title: "Sektionskortsblankett",
		subtitle: "Köp betalat med sektionskortet",
		heading: "Typ av transaktion",
		signature: "Signatur",
	},
	expense: {
		title: "Utläggsblankett",
		subtitle: "Utlägg som ska betalas tillbaka",
		heading: "Typ av utlägg",
		signature: "Signatur inköpare",
	},
} as const;

type Details = {
	costCentre: string;
	account: string;
	event: string;
	purchase: string;
	amount: string;
	name: string; // only used by the card variant; expense uses payee.name
	comment: string;
	date: string;
};

export default function ReceiptForm({
	variant,
}: {
	variant: ReceiptFormVariant;
}) {
	const { t } = useTranslation("treasurer-forms");
	const isExpense = variant === "expense";

	const [payee, setPayee] = useState<Payee>(emptyPayee);
	const [details, setDetails] = useState<Details>(() => ({
		costCentre: "",
		account: "",
		event: "",
		purchase: "",
		amount: "",
		name: "",
		comment: "",
		date: todayIso(),
	}));
	const [signature, setSignature] = useState<PdfImage | null>(null);
	const [receipt, setReceipt] = useState<PdfImage[] | null>(null);

	const set =
		(key: keyof Details) =>
		(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
			setDetails((d) => ({ ...d, [key]: e.target.value }));

	const name = isExpense ? payee.name : details.name;
	const amount = parseAmount(details.amount);
	const approvers = COST_CENTRES.find(
		(c) => c.code === details.costCentre,
	)?.approvers;

	// Text areas longer than this are cut off in the PDF.
	const purchaseTooLong =
		receiptAreaLineCount(details.purchase) > MAX_AREA_LINES;
	const commentTooLong = receiptAreaLineCount(details.comment) > MAX_AREA_LINES;
	const tooLongHint = (
		<span className="text-destructive">
			{t("text_too_long", { max: MAX_AREA_LINES })}
		</span>
	);

	function validate(): string | null {
		if (!name.trim()) return "errors.name_missing";
		if (isExpense && !payee.bank.trim()) return "errors.bank_missing";
		if (!details.costCentre) return "errors.cost_centre_missing";
		if (!details.account) return "errors.account_missing";
		if (!details.purchase.trim()) return "errors.purchase_missing";
		if (purchaseTooLong || commentTooLong) return "errors.text_too_long";
		if (amount <= 0) return "errors.amount_invalid";
		if (!signature) return "errors.signature_missing";
		if (!details.date) return "errors.date_missing";
		if (!receipt) return "errors.receipt_missing";
		return null;
	}

	function handleSubmit(event: React.FormEvent) {
		event.preventDefault();
		const error = validate();
		if (error || !signature || !receipt) {
			toast.error(t(`${error}`));
			return;
		}

		const text = PDF_TEXT[variant];
		const typeGroup: PdfGroup = {
			heading: text.heading,
			fields: [
				{
					kind: "text",
					label: "Resultatenhet",
					value: costCentreLabel(details.costCentre),
				},
				{ kind: "text", label: "Konto", value: accountLabel(details.account) },
				{
					kind: "text",
					label: "Eventuellt evenemang",
					value: details.event.trim(),
				},
				{
					kind: "area",
					label: "Vad som inhandlats",
					value: details.purchase.trim(),
				},
				{ kind: "money", label: "Summa", value: formatKr(amount) },
				...(isExpense
					? []
					: [{ kind: "text" as const, label: "Namn", value: name.trim() }]),
				{
					kind: "area",
					label: "Övrig kommentar",
					value: details.comment.trim(),
				},
				{ kind: "sign", label: text.signature, image: signature },
				{
					kind: "text",
					label: "Datum blanketten skrevs",
					value: details.date,
				},
			],
		};
		const groups: PdfGroup[] = isExpense
			? [
					{
						heading: "Betala ut till följande person",
						fields: payeePdfFields(payee).map((f) => ({
							kind: "text" as const,
							...f,
						})),
					},
					typeGroup,
				]
			: [typeGroup];

		try {
			const doc = buildReceiptPdf(
				{ title: text.title, subtitle: text.subtitle, name: name.trim() },
				groups,
				receipt,
			);
			doc.save(buildFilename(text.title, name, details.date));
			toast.success(t("pdf_created"));
		} catch (e) {
			toast.error(
				t("errors.pdf_failed", {
					message: e instanceof Error ? e.message : String(e),
				}),
			);
		}
	}

	return (
		<form onSubmit={handleSubmit} className="flex flex-col gap-8" noValidate>
			<p className="text-muted-foreground">{t(`${variant}.intro`)}</p>

			{isExpense && <PayeeFields value={payee} onChange={setPayee} />}

			<Section title={t(`${variant}.type_heading`)}>
				<div className="grid gap-4 sm:grid-cols-2">
					<Field
						label={t("cost_centre")}
						hint={approvers && t("approved_by", { approvers: approvers })}
					>
						{(id) => (
							<Select
								value={details.costCentre}
								onValueChange={(v) =>
									setDetails((d) => ({ ...d, costCentre: v }))
								}
							>
								<SelectTrigger id={id}>
									<SelectValue placeholder={t("choose_cost_centre")} />
								</SelectTrigger>
								<SelectContent>
									{COST_CENTRES.map((c) => (
										<SelectItem key={c.code} value={c.code}>
											{costCentreLabel(c.code)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						)}
					</Field>
					<Field label={t("account")}>
						{(id) => (
							<Select
								value={details.account}
								onValueChange={(v) => setDetails((d) => ({ ...d, account: v }))}
							>
								<SelectTrigger id={id}>
									<SelectValue placeholder={t("choose_account")} />
								</SelectTrigger>
								<SelectContent>
									{ACCOUNTS.map((a) => (
										<SelectItem key={a.code} value={a.code}>
											{accountLabel(a.code)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						)}
					</Field>
				</div>

				<Field label={t("event")} optional>
					{(id) => (
						<Input id={id} value={details.event} onChange={set("event")} />
					)}
				</Field>
				<Field label={t("purchase")} hint={purchaseTooLong && tooLongHint}>
					{(id) => (
						<Textarea
							id={id}
							rows={3}
							value={details.purchase}
							onChange={set("purchase")}
						/>
					)}
				</Field>

				<div className="grid gap-4 sm:grid-cols-2">
					<Field
						label={t("amount")}
						hint={
							amount > OVER_LIMIT_KR && (
								<span className="text-destructive">
									{t("over_limit", {
										limit: formatKr(OVER_LIMIT_KR, 0),
									})}
								</span>
							)
						}
					>
						{(id) => (
							<Input
								id={id}
								inputMode="decimal"
								placeholder="0,00"
								value={details.amount}
								onChange={set("amount")}
							/>
						)}
					</Field>
					{!isExpense && (
						<Field label={t("name")}>
							{(id) => (
								<Input id={id} value={details.name} onChange={set("name")} />
							)}
						</Field>
					)}
				</div>

				<Field
					label={t("comment")}
					optional
					hint={commentTooLong && tooLongHint}
				>
					{(id) => (
						<Textarea
							id={id}
							rows={2}
							value={details.comment}
							onChange={set("comment")}
						/>
					)}
				</Field>

				<Field label={t(`${variant}.signature`)}>
					{() => <SignaturePad onChange={setSignature} />}
				</Field>

				<Field label={t("date")}>
					{(id) => (
						<Input
							id={id}
							type="date"
							className="w-fit"
							value={details.date}
							onChange={set("date")}
						/>
					)}
				</Field>
			</Section>

			<Section title={t("receipt_heading")}>
				<ReceiptInput value={receipt} onChange={setReceipt} />
			</Section>

			<Button type="submit" className="self-start">
				{t("create_pdf")}
			</Button>
		</form>
	);
}
