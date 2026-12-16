"use client";

import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronDown } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import MileageForm from "./MileageForm";
import ReceiptForm from "./ReceiptForm";
import { COST_CENTRES, TREASURER_EMAIL } from "./constants";

/*
 * Forms for the treasurer (sektionskort, utlägg, milersättning). Everything
 * happens locally in the browser: nothing is uploaded, the user downloads a
 * PDF and submits it to the treasurer themselves.
 */

function AttestationList() {
	const { t } = useTranslation("treasurer-forms");
	return (
		<Collapsible className="rounded-md border p-4">
			<CollapsibleTrigger className="group flex w-full items-center justify-between font-semibold">
				{t("attestation.title")}
				<ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
			</CollapsibleTrigger>
			<CollapsibleContent className="pt-4">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>{t("attestation.code")}</TableHead>
							<TableHead>{t("attestation.name")}</TableHead>
							<TableHead>{t("attestation.approvers")}</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{COST_CENTRES.map((c) => (
							<TableRow key={c.code}>
								<TableCell>{c.code}</TableCell>
								<TableCell>{c.name}</TableCell>
								<TableCell>{c.approvers}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
				<p className="mt-2 text-sm text-muted-foreground">
					{t("attestation.footnote")}
				</p>
			</CollapsibleContent>
		</Collapsible>
	);
}

const TABS = ["card", "expense", "mileage"] as const;

export default function TreasurerForms() {
	const { t } = useTranslation("treasurer-forms");

	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pb-12">
			<div>
				<h1 className="text-3xl font-bold text-primary">{t("title")}</h1>
				<p className="text-muted-foreground">
					<Trans
						t={t}
						i18nKey="description"
						values={{ email: TREASURER_EMAIL }}
						components={{
							mail: (
								// biome-ignore lint/a11y/useAnchorContent: Trans fills in the address
								<a
									href={`mailto:${TREASURER_EMAIL}`}
									className="text-primary underline"
								/>
							),
						}}
					/>
				</p>
			</div>

			<Tabs defaultValue="card">
				<TabsList className="h-auto flex-wrap">
					{TABS.map((tab) => (
						<TabsTrigger key={tab} value={tab}>
							{t(`${tab}.self`)}
						</TabsTrigger>
					))}
				</TabsList>

				{/* forceMount keeps each form's state when switching tabs */}
				<TabsContent
					value="card"
					forceMount
					className="flex flex-col gap-6 data-[state=inactive]:hidden"
				>
					<ReceiptForm variant="card" />
					<AttestationList />
				</TabsContent>
				<TabsContent
					value="expense"
					forceMount
					className="flex flex-col gap-6 data-[state=inactive]:hidden"
				>
					<ReceiptForm variant="expense" />
					<AttestationList />
				</TabsContent>
				<TabsContent
					value="mileage"
					forceMount
					className="data-[state=inactive]:hidden"
				>
					<MileageForm />
				</TabsContent>
			</Tabs>
		</div>
	);
}
