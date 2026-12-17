"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type ReactNode, useId } from "react";
import { useTranslation } from "react-i18next";

export function Section({
	title,
	children,
}: {
	title: string;
	children: ReactNode;
}) {
	return (
		<section className="flex flex-col gap-4">
			<h2 className="text-xl font-semibold border-b-2 border-primary pb-1">
				{title}
			</h2>
			{children}
		</section>
	);
}

export function Field({
	label,
	optional,
	hint,
	children,
}: {
	label: string;
	optional?: boolean;
	hint?: ReactNode;
	children: (id: string) => ReactNode;
}) {
	const { t } = useTranslation("treasurer-forms");
	const id = useId();
	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor={id}>
				{label}
				{optional && (
					<span className="ml-1 font-normal text-muted-foreground">
						({t("optional")})
					</span>
				)}
			</Label>
			{children(id)}
			{hint && <p className="text-sm text-muted-foreground">{hint}</p>}
		</div>
	);
}

export type Payee = {
	name: string;
	bank: string;
	clearing: string;
	account: string;
};

export const emptyPayee: Payee = {
	name: "",
	bank: "",
	clearing: "",
	account: "",
};

/** Payout details, shared by the expense and mileage forms. */
export function PayeeFields({
	value,
	onChange,
}: {
	value: Payee;
	onChange: (value: Payee) => void;
}) {
	const { t } = useTranslation("treasurer-forms");
	const set = (key: keyof Payee) => (e: React.ChangeEvent<HTMLInputElement>) =>
		onChange({ ...value, [key]: e.target.value });

	return (
		<Section title={t("payee_heading")}>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field label={t("name")}>
					{(id) => <Input id={id} value={value.name} onChange={set("name")} />}
				</Field>
				<Field label={t("bank")}>
					{(id) => <Input id={id} value={value.bank} onChange={set("bank")} />}
				</Field>
				<Field label={t("clearing")} optional>
					{(id) => (
						<Input
							id={id}
							inputMode="numeric"
							value={value.clearing}
							onChange={set("clearing")}
						/>
					)}
				</Field>
				<Field label={t("account_number")} optional>
					{(id) => (
						<Input
							id={id}
							inputMode="numeric"
							value={value.account}
							onChange={set("account")}
						/>
					)}
				</Field>
			</div>
		</Section>
	);
}

/** Payee fields as they appear on the PDF (always Swedish). */
export function payeePdfFields(payee: Payee) {
	return [
		{ label: "Namn", value: payee.name.trim() },
		{ label: "Bank", value: payee.bank.trim() },
		{ label: "Clearingnummer", value: payee.clearing.trim() },
		{ label: "Kontonummer", value: payee.account.trim() },
	];
}
