import { IdleClockProvider } from "@/components/games/common/IdleClock";
import { MemberGate } from "@/components/games/common/MemberGate";
import type { PropsWithChildren } from "react";
import "./games.css";

export default function GamesLayout({ children }: PropsWithChildren) {
	return (
		<MemberGate>
			<IdleClockProvider>
				{/* Full height below the 5rem nav bar */}
				<div className="flex h-[calc(100dvh-5rem)] min-h-[400px] flex-col overflow-hidden">
					{children}
				</div>
			</IdleClockProvider>
		</MemberGate>
	);
}
