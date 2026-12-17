/** Where the finished PDFs are sent. */
export const TREASURER_EMAIL = "kass@fsektionen.se";

/** Purchases above this amount must be cleared with the treasurer or chair in advance. */
export const OVER_LIMIT_KR = 5000;

/** Mileage allowance, kr per Swedish mil (10 km). */
export const MILEAGE_RATE_KR = 25;

/** The PDF has no pagination, so the trip table is capped. */
export const MAX_TRIPS = 20;

export type CostCentre = { code: string; name: string; approvers: string };

/** Resultatenheter and who may approve (attestera) costs on each of them. */
export const COST_CENTRES: CostCentre[] = [
	{ code: "ADM1", name: "Administration", approvers: "Ordförande, Kassör" },
	{ code: "ADM2", name: "Administration", approvers: "Ordförande, Kassör" },
	{
		code: "CAF1",
		name: "Cafémästeriet",
		approvers: "Cafémästare, Vice Cafém.",
	},
	{
		code: "FNU1",
		name: "Näringslivsutskottet",
		approvers: "Näringslivsansvarig, vice när.",
	},
	{
		code: "FNU2",
		name: "FARAD",
		approvers: "Proj.led. FARAD, Näringslivs.",
	},
	{
		code: "KUL1",
		name: "Kulturministeriet",
		approvers: "Kulturminister, Reisemeister",
	},
	{
		code: "KUL2",
		name: "Atleter",
		approvers: "Kulturminister, Idrottsförman",
	},
	{
		code: "KUL3",
		name: "Sångarstriden",
		approvers: "Kulturminister, SåS-förman",
	},
	{
		code: "LIK1",
		name: "Likabehandlingsutskottet",
		approvers: "Likabehandlingsordförande",
	},
	{ code: "NOL1", name: "Nollningen", approvers: "Överfös, Cofös, Nollkass" },
	{ code: "PRY1", name: "Prylmästeriet", approvers: "Prylmästare" },
	{ code: "PRY2", name: "F-bilen", approvers: "Bilförman, Prylmästare" },
	{ code: "SAN1", name: "Sanningsministeriet", approvers: "Sanningsminister" },
	{
		code: "SEX1",
		name: "Sexmästeriet",
		approvers: "Sexmästare, Vice sexmästare",
	},
	{ code: "STU1", name: "Studierådet", approvers: "Utbildningsminister" },
];

export type Account = { code: string; name: string };

export const ACCOUNTS: Account[] = [
	{ code: "4210", name: "Arrangemangskostnad" },
	{ code: "4311", name: "Inköp mat" },
	{ code: "4312", name: "Inköp måltidsdryck" },
	{ code: "4313", name: "Inköp bröd" },
	{ code: "4321", name: "Inköp varor" },
	{ code: "4331", name: "Inköp overaller" },
	{ code: "4411", name: "Inköp pubmat" },
	{ code: "4412", name: "Inköp pubdryck" },
	{ code: "4490", name: "Övriga kostnader" },
	{ code: "5221", name: "Korttidshyra av inventarier och verktyg" },
	{ code: "5222", name: "Hyra lokal" },
	{ code: "5240", name: "Domänkostnader" },
	{ code: "5420", name: "Programvaror" },
	{ code: "5460", name: "Förbrukningsmaterial" },
	{ code: "5480", name: "Arbetskläder" },
	{ code: "5510", name: "Reparation och underhåll" },
	{ code: "5511", name: "Drivmedel" },
	{ code: "5612", name: "Skatt/försäkring" },
	{ code: "5619", name: "Övriga personbilskostnader" },
	{ code: "5822", name: "Hyra av transport/fordon" },
	{ code: "6070", name: "Representation" },
	{ code: "6150", name: "Tryckkostnader" },
	{ code: "6604", name: "Externa utgifter" },
	{ code: "6610", name: "Inköp inventarier" },
	{ code: "6950", name: "Avgift till myndighet" },
	{ code: "6980", name: "Föreningsavgifter" },
	{ code: "7691", name: "Mötesfika" },
	{ code: "7692", name: "Utskottstack" },
	{ code: "7693", name: "Skifteskostnad" },
	{ code: "7694", name: "Funktionärstack" },
	{ code: "7695", name: "Arbetskostnad" },
	{ code: "7910", name: "Stipendiekostnad" },
];

export function costCentreLabel(code: string): string {
	const entry = COST_CENTRES.find((c) => c.code === code);
	return entry ? `${entry.code} - ${entry.name}` : "";
}

export function accountLabel(code: string): string {
	const entry = ACCOUNTS.find((a) => a.code === code);
	return entry ? `${entry.code} - ${entry.name}` : "";
}
