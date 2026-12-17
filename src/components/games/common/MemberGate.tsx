"use client";

import { getMeOptions } from "@/api/@tanstack/react-query.gen";
import { LoadingErrorCard } from "@/components/LoadingErrorCard";
import { useQuery } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";

/** The games are only available to members of the guild */
export function MemberGate({ children }: PropsWithChildren) {
	const { t } = useTranslation("main");
	const { data, error, isPending } = useQuery(getMeOptions());

	if (isPending) return <LoadingErrorCard />;
	if (error) return <LoadingErrorCard error={error} />;
	if (!data) return <LoadingErrorCard error={t("games.error_fetching_user")} />;
	if (!data.is_member)
		return <LoadingErrorCard error={t("games.not_member")} />;

	return <>{children}</>;
}
