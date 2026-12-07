"use client";

import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { CalendarEvent } from "@/utils/full-calendar-seed";
import { EventDeleteForm } from "./full-calendar-delete-form";
import { EventEditForm } from "./full-calendar-edit-form";
import { useEvents } from "@/utils/full-calendar-event-context";
import {
	X,
	Calendar,
	Repeat,
	Star,
	Utensils,
	Beer,
	CreditCard,
	Lock,
	Check,
} from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { getMeOptions } from "@/api/@tanstack/react-query.gen";
import { useRouter } from "next/navigation";
import { EventFeatureBadges, EventSignupBadges } from "./event-badges";
import type { EventRead } from "@/api";

interface EventViewProps {
	event?: CalendarEvent;
	showDescription: boolean;
	editDescription: boolean;
	handleOpenDetails?: ((event?: CalendarEvent) => void) | null;
	handleConfirm?: ((event?: CalendarEvent) => void) | null;
	canConfirmEvent?: (event: CalendarEvent) => boolean;
	disableEdit: boolean;
	enableAllDay?: boolean;
	enableTrueEventProperties?: boolean;
	enableCarProperties?: boolean;
	disableConfirmField?: boolean;
	disableEditOfOthers?: boolean; // Optional prop to disable editing of others' events
	enableRoomBookingProperties?: boolean;
	showManageSignupsButton?: boolean;
	enableCafeShiftProperties?: boolean;
}

function FormatTimeSpan(
	start: Date | undefined,
	end: Date | undefined,
	language: string,
) {
	if (!start || !end) return "";
	if (start.getDate() === end.getDate()) {
		return `${start.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" })} - ${end.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" })}`;
	}
	return `${start.toLocaleDateString(language)} ${start.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" })} - ${end.toLocaleDateString(language)} ${end.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" })}`;
}

export function EventView({
	event,
	showDescription,
	editDescription,
	handleOpenDetails,
	handleConfirm,
	canConfirmEvent,
	disableEdit,
	enableAllDay = true,
	enableTrueEventProperties = false,
	enableCarProperties = false,
	disableConfirmField = false,
	disableEditOfOthers = false,
	enableRoomBookingProperties = false,
	showManageSignupsButton = false,
	enableCafeShiftProperties = false,
}: EventViewProps) {
	const { eventViewOpen, setEventViewOpen } = useEvents();
	const { t, i18n } = useTranslation("calendar");
	const router = useRouter();

	// Calculate if the event should be editable

	const { data } = useQuery({
		...getMeOptions(),
		staleTime: 30 * 60 * 1000, // Don't refetch for 30 minutes
		refetchOnWindowFocus: false,
	});

	let isEditable = !disableEdit;

	// If disableEditOfOthers is true, check if the user_id of the event matches the current user's id
	if (
		enableCarProperties &&
		disableEditOfOthers &&
		event?.user_id &&
		event.user_id !== data?.id
	) {
		isEditable = false;
	}

	return (
		<>
			<AlertDialog open={eventViewOpen}>
				<AlertDialogContent>
					<AlertDialogDescription className="sr-only">
						A popup dialog showing details about an event of some kind.
					</AlertDialogDescription>
					<AlertDialogHeader>
						<AlertDialogTitle className="flex flex-row justify-between items-center">
							{i18n.language === "en" && event?.title_en
								? (event?.title_en as string)
								: (event?.title_sv as string)}
							<AlertDialogCancel
								onClick={() => {
									setEventViewOpen(false);
								}}
							>
								<X className="h-5 w-5" />
							</AlertDialogCancel>
						</AlertDialogTitle>
						<table>
							<tbody>
								<tr>
									<th>{t("view.time")}</th>
									<td>
										{FormatTimeSpan(event?.start, event?.end, i18n.language)}
									</td>
								</tr>
								{showDescription && (
									<tr>
										<th>{t("admin:events.description")}</th>
										<td>
											{(() => {
												const raw =
													i18n.language === "en" &&
													!enableCarProperties &&
													!enableRoomBookingProperties
														? event?.description_en
														: event?.description_sv;
												const desc = typeof raw === "string" ? raw : "";
												// truncate if too long
												return desc.length > 30
													? `${desc.slice(0, 30)}…`
													: desc;
											})()}
										</td>
									</tr>
								)}
								{event && enableTrueEventProperties && (
									<tr>
										<th>{t("admin:events.features")}</th>
										<td>
											<EventFeatureBadges
												event={event as unknown as EventRead}
												containerClassName="flex flex-wrap gap-2"
												badgeClassName="flex items-center gap-1"
												iconClassName="h-3 w-3"
											/>
										</td>
									</tr>
								)}
								{event && enableTrueEventProperties && (
									<>
										{/* These are all temporary and should be changed at some point */}
										<tr>
											<th>{t("admin:events.council")}</th>
											<td>
												{i18n.language === "en"
													? ((event.council_name_en ?? "") as string)
													: ((event.council_name_sv ?? "") as string)}
											</td>
										</tr>
										<tr>
											<th>{t("admin:events.location")}</th>
											<td>
												{!(event.location as string) ? (
													<span className="text-muted-foreground text-sm">
														{t("admin:events.no_location")}
													</span>
												) : (
													<>{event.location as string}</>
												)}
											</td>
										</tr>
										<tr>
											<th>{t("admin:events.dress_code")}</th>
											<td>
												{!(event.dress_code as string) ? (
													<span className="text-muted-foreground text-sm">
														{t("admin:events.no_dress_code")}
													</span>
												) : (
													<>{event.dress_code as string}</>
												)}
											</td>
										</tr>
										<tr>
											<th>{t("admin:events.max_event_users")}</th>
											<td>
												{event.max_event_users === 0 ? (
													<span className="text-muted-foreground text-sm">
														{t("admin:events.no_max_event_users")}
													</span>
												) : (
													<>{event.max_event_users as number}</>
												)}
											</td>
										</tr>
										<tr>
											<th>{t("admin:events.price")}</th>
											<td>
												{event.price !== 0 ? (
													<>
														{event.price as number} {"kr"}
													</>
												) : (
													<span className="text-muted-foreground text-sm">
														{t("admin:events.free")}
													</span>
												)}
											</td>
										</tr>
									</>
								)}
								{event && enableCarProperties && (
									<>
										<tr>
											<th>{t("admin:car.personal")}</th>
											<td>{event.personal ? t("admin:yes") : t("admin:no")}</td>
										</tr>
										<tr>
											<th>{t("admin:car.confirmed")}</th>
											<td>
												{event.confirmed ? t("admin:yes") : t("admin:no")}
											</td>
										</tr>
									</>
								)}
								{event && enableCarProperties && (
									<tr>
										<th>{t("admin:events.council")}</th>
										<td>
											{/* If there is no council name, or if the event is personal */}
											{/* show "No Council", otherwise show the council name */}
											{!(i18n.language === "en"
												? event.council_name_en
												: event.council_name_sv) || event.personal ? (
												<span className="text-muted-foreground text-sm">
													{t("admin:car.no_council")}
												</span>
											) : (
												<>
													{i18n.language === "en"
														? event.council_name_en
														: event.council_name_sv}
												</>
											)}
										</td>
									</tr>
								)}
								{event && enableRoomBookingProperties && (
									<tr>
										<th>{t("admin:room_bookings.council")}</th>
										<td>
											{i18n.language === "en"
												? (event.council_name_en as string)
												: (event.council_name_sv as string)}
										</td>
									</tr>
								)}
								{event && enableRoomBookingProperties && (
									<tr>
										<th>{t("admin:room_bookings.room")}</th>
										<td>{event.room as string}</td>
									</tr>
								)}
								{event &&
									enableRoomBookingProperties &&
									typeof event.confirmed === "boolean" && (
										<tr>
											<th>{t("admin:room_bookings.confirmed")}</th>
											<td>
												{event.confirmed ? t("admin:yes") : t("admin:no")}
											</td>
										</tr>
									)}
							</tbody>
						</table>
						{event && enableTrueEventProperties && (
							<EventSignupBadges
								event={event as unknown as EventRead}
								containerClassName="flex flex-wrap gap-2 m-2 "
								badgeClassName="text-sm"
								showMissingTexts={false}
							/>
						)}
					</AlertDialogHeader>
					<AlertDialogFooter>
						<div className="flex flex-wrap gap-2">
							{handleOpenDetails != null && (
								<Button
									variant="outline"
									onClick={() => handleOpenDetails(event)}
								>
									{t("details")}
								</Button>
							)}
							{handleConfirm != null &&
								event?.confirmed === false &&
								(canConfirmEvent?.(event) ?? true) && (
									<Button
										variant="outline"
										className="border-yellow-500 text-yellow-700 bg-yellow-50"
										onClick={() => {
											handleConfirm(event);
											setEventViewOpen(false);
										}}
									>
										<Check />
										{t("admin:room_bookings.confirm")}
									</Button>
								)}
							{showManageSignupsButton && event?.id && (
								<Button
									variant="outline"
									onClick={() =>
										router.push(`/admin/events/signups?id=${event.id}`)
									}
								>
									{t("admin:events.manage_signups")}
								</Button>
							)}
							{isEditable && (
								<EventDeleteForm id={event?.id} title_sv={event?.title_sv} />
							)}
							{isEditable && (
								<EventEditForm
									oldEvent={event}
									event={event}
									isDrag={false}
									editDescription={editDescription}
									enableAllDay={enableAllDay}
									enableTrueEventProperties={enableTrueEventProperties}
									enableCarProperties={enableCarProperties}
									disableConfirmField={disableConfirmField}
									enableRoomBookingProperties={enableRoomBookingProperties}
									enableCafeShiftProperties={enableCafeShiftProperties}
								/>
							)}
						</div>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
