"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Table,
	TableBody,
	TableCell,
	TableFooter,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { MAX_TRIPS, MILEAGE_RATE_KR } from "./constants";
import { PayeeFields, Section, emptyPayee, payeePdfFields } from "./fields";
import { buildFilename, formatKr, parseAmount, todayIso } from "./format";
import { buildMileagePdf, tripPurposeFits } from "./pdf";

type TripRow = { key: number; date: string; purpose: string; mil: string };

const PDF_TITLE = "Milersättning";
const PDF_SUBTITLE = "Ersättning för resa med egen bil";

let nextKey = 0;
const newRow = (): TripRow => ({
	key: nextKey++,
	date: "",
	purpose: "",
	mil: "",
});

export default function MileageForm() {
	const { t } = useTranslation("treasurer-forms");
	const [payee, setPayee] = useState(emptyPayee);
	const [rows, setRows] = useState<TripRow[]>(() => [newRow()]);

	const total = rows.reduce(
		(sum, row) => sum + parseAmount(row.mil) * MILEAGE_RATE_KR,
		0,
	);

	function updateRow(key: number, patch: Partial<TripRow>) {
		setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
	}

	function handleSubmit(event: React.FormEvent) {
		event.preventDefault();

		const trips = rows
			.map((r) => ({
				date: r.date,
				purpose: r.purpose.trim(),
				mil: parseAmount(r.mil),
			}))
			.filter((trip) => trip.date || trip.purpose || trip.mil > 0);

		let error: string | null = null;
		if (!payee.name.trim()) error = "errors.name_missing";
		else if (!payee.bank.trim()) error = "errors.bank_missing";
		else if (trips.length === 0) error = "errors.no_trips";
		else if (trips.some((trip) => !trip.date || !trip.purpose || trip.mil <= 0))
			error = "errors.trip_incomplete";
		else if (trips.some((trip) => !tripPurposeFits(trip.purpose)))
			error = "errors.trip_purpose_too_long";
		if (error) {
			toast.error(t(`${error}`));
			return;
		}

		try {
			const doc = buildMileagePdf(
				{ title: PDF_TITLE, subtitle: PDF_SUBTITLE },
				payeePdfFields(payee),
				trips,
				MILEAGE_RATE_KR,
			);
			doc.save(buildFilename(PDF_TITLE, payee.name, todayIso()));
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
			<p className="text-muted-foreground">
				{t("mileage.intro", {
					rate: formatKr(MILEAGE_RATE_KR),
				})}
			</p>

			<PayeeFields value={payee} onChange={setPayee} />

			<Section title={t("mileage.trips_heading")}>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>{t("date")}</TableHead>
							<TableHead className="min-w-48">{t("mileage.purpose")}</TableHead>
							<TableHead>{t("mileage.mil")}</TableHead>
							<TableHead className="text-right">{t("mileage.sum")}</TableHead>
							<TableHead />
						</TableRow>
					</TableHeader>
					<TableBody>
						{rows.map((row, index) => {
							const mil = parseAmount(row.mil);
							const purposeTooLong = !tripPurposeFits(row.purpose);
							const n = index + 1;
							return (
								<TableRow key={row.key}>
									<TableCell>
										<Input
											type="date"
											aria-label={t("mileage.date_aria", { n })}
											value={row.date}
											onChange={(e) =>
												updateRow(row.key, { date: e.target.value })
											}
										/>
									</TableCell>
									<TableCell>
										<Input
											aria-label={t("mileage.purpose_aria", {
												n,
											})}
											aria-invalid={purposeTooLong}
											value={row.purpose}
											onChange={(e) =>
												updateRow(row.key, { purpose: e.target.value })
											}
										/>
										{purposeTooLong && (
											<p className="mt-1 text-xs text-destructive">
												{t("mileage.purpose_too_long")}
											</p>
										)}
									</TableCell>
									<TableCell>
										<Input
											inputMode="decimal"
											className="w-24"
											aria-label={t("mileage.mil_aria", { n })}
											value={row.mil}
											onChange={(e) =>
												updateRow(row.key, { mil: e.target.value })
											}
										/>
									</TableCell>
									<TableCell className="text-right whitespace-nowrap tabular-nums">
										{mil > 0 ? formatKr(mil * MILEAGE_RATE_KR) : "–"}
									</TableCell>
									<TableCell>
										<Button
											type="button"
											variant="ghost"
											size="icon"
											disabled={rows.length === 1}
											aria-label={t("mileage.remove_trip")}
											onClick={() =>
												setRows((rs) => rs.filter((r) => r.key !== row.key))
											}
										>
											<Trash2 className="h-4 w-4" />
										</Button>
									</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
					<TableFooter>
						<TableRow>
							<TableCell colSpan={3} className="font-semibold">
								{t("mileage.total")}
							</TableCell>
							<TableCell className="text-right font-semibold whitespace-nowrap tabular-nums">
								{formatKr(total)}
							</TableCell>
							<TableCell />
						</TableRow>
					</TableFooter>
				</Table>
				<Button
					type="button"
					variant="outline"
					className="self-start"
					disabled={rows.length >= MAX_TRIPS}
					onClick={() => setRows((rs) => [...rs, newRow()])}
				>
					<Plus className="h-4 w-4" />
					{t("mileage.add_trip")}
				</Button>
			</Section>

			<Button type="submit" className="self-start">
				{t("create_pdf")}
			</Button>
		</form>
	);
}
