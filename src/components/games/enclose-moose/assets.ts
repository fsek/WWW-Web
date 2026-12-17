import { CellType } from "./grid";

const IMG = "/games/enclose-moose/img/";
const AUDIO = "/games/enclose-moose/audio/";

/** Small seeded PRNG (mulberry32), standing in for Dart's seeded Random */
export function seededRandom(seed: number) {
	let state = seed >>> 0;
	const next = () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	return {
		nextDouble: next,
		nextInt: (max: number) => Math.floor(next() * max),
	};
}
export type SeededRandom = ReturnType<typeof seededRandom>;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export const animationWheatFrames = range(4).map(
	(i) => `${IMG}wheat/animation${i}.png`,
);
export const idleWheatFrames = range(4).map((i) => `${IMG}wheat/idle${i}.png`);
export const cornerIdleWaterFrames = range(2).map(
	(i) => `${IMG}water/corner_idle${i}.png`,
);
export const wallAnimationFrames = range(4).map(
	(i) => `${IMG}wall/animation${i}.png`,
);
export const wallIdleFrames = [`${IMG}wall/idle0.png`];
export const portalIdleFrames = range(4).map(
	(i) => `${IMG}portal/idle${i}.png`,
);
export const beeAnimationFrames = range(3).map(
	(i) => `${IMG}bees/animation${i}.png`,
);

/** Animation frames of the fruits; forward when enclosed, otherwise the reverse animation */
export function fruitAnimationFrames(type: CellType, isForward: boolean) {
	const name = type === CellType.cherry ? "cherry" : "apple";
	if (isForward) {
		return range(4).map((i) => `${IMG}${name}/forward_animation${i}.png`);
	}
	return range(3)
		.map((i) => `${IMG}${name}/reverse_animation${i}.png`)
		.reverse();
}

/** Start (not enclosed) or end (enclosed) idle frames of bonuses and the moose */
export function stateIdleFrames(type: CellType, isStart: boolean) {
	const name =
		type === CellType.cherry
			? "cherry"
			: type === CellType.apple
				? "apple"
				: type === CellType.bees
					? "bees"
					: "moose";
	const prefix = isStart ? "start" : "end";
	return range(2).map((i) => `${IMG}${name}/${prefix}_idle${i}.png`);
}

export function grassIdleFrames(random: SeededRandom) {
	if (random.nextDouble() < 0.003) {
		return [`${IMG}grass/2_idle0.png`, `${IMG}grass/2_idle1.png`];
	}
	const grasses = [
		[`${IMG}grass/0_idle0.png`],
		[`${IMG}grass/1_idle0.png`, `${IMG}grass/1_idle1.png`],
	];
	return grasses[random.nextInt(grasses.length)];
}

/** @param landAround see EncloseGrid.getLandAround */
export function waterIdleFrames(random: SeededRandom, landAround: boolean[]) {
	const code = landAround
		.slice(0, 4)
		.map((isLand) => (isLand ? "1" : "0"))
		.join("");
	if (code === "0000") {
		if (landAround.some((isLand) => isLand)) {
			return [`${IMG}water/${code}0_idle0.png`];
		}
		if (random.nextDouble() < 0.003) {
			return [
				`${IMG}water/${code}2_idle0.png`,
				`${IMG}water/${code}2_idle1.png`,
			];
		}
		const waters = [
			[`${IMG}water/${code}0_idle0.png`],
			[`${IMG}water/${code}1_idle0.png`, `${IMG}water/${code}1_idle1.png`],
		];
		return waters[random.nextInt(waters.length)];
	}
	return [`${IMG}water/${code}_idle0.png`, `${IMG}water/${code}_idle1.png`];
}

/** Every image, for preloading */
export function getAllFrames(): string[] {
	const frames = [
		...animationWheatFrames,
		...idleWheatFrames,
		...cornerIdleWaterFrames,
		...wallAnimationFrames,
		...wallIdleFrames,
		...portalIdleFrames,
		...beeAnimationFrames,
		`${IMG}grass/0_idle0.png`,
		`${IMG}grass/1_idle0.png`,
		`${IMG}grass/1_idle1.png`,
		`${IMG}grass/2_idle0.png`,
		`${IMG}grass/2_idle1.png`,
	];
	for (const type of [CellType.cherry, CellType.apple]) {
		frames.push(
			...fruitAnimationFrames(type, true),
			...fruitAnimationFrames(type, false),
		);
	}
	for (const type of [
		CellType.cherry,
		CellType.apple,
		CellType.bees,
		CellType.moose,
	]) {
		frames.push(
			...stateIdleFrames(type, true),
			...stateIdleFrames(type, false),
		);
	}
	for (let i = 0; i < 16; i++) {
		const code = i.toString(2).padStart(4, "0");
		if (code === "0000") {
			frames.push(
				`${IMG}water/${code}0_idle0.png`,
				`${IMG}water/${code}1_idle0.png`,
				`${IMG}water/${code}1_idle1.png`,
				`${IMG}water/${code}2_idle0.png`,
				`${IMG}water/${code}2_idle1.png`,
			);
		} else {
			frames.push(
				`${IMG}water/${code}_idle0.png`,
				`${IMG}water/${code}_idle1.png`,
			);
		}
	}
	return frames;
}

const FREED_VOICELINES: [string, string][] = [
	["I love being a moose, and being free!", "being_a_moose_and_being_free"],
	["Moohoho... I can escape thiiis wayyyyy", "escape_this_way_2"],
	["Moohoho... I can escape this way", "escape_this_way_3"],
	["Moo... I can escape this waaayy", "escape_this_way_4"],
	["I can escape this wayyy", "escape_this_way"],
	[
		"I love being free, because I'm a moose! Moo moo",
		"free_because_im_a_moose",
	],
	["Goodbye! Mooo", "goodbye_moo"],
	["I'm a mooooose", "im_a_moose_2"],
	["I'm a moose. Moo!", "im_a_moose_3"],
	["Moo! I'm a moose", "im_a_moose_4"],
	["Moo moo, I'm a moose!", "im_a_moose_5"],
	["I'm a moose!", "im_a_moose"],
	["I'm freeeee!", "im_free_2"],
	["I'm freeeee! Mooooo", "im_free"],
	["I'm moosing it!", "moosing_it"],
	["Iiit's moosing tiiime!", "moosing_time"],
	["Moo! You will never catch me", "never_catch_me"],
	["You will never be able to enclose ME!", "never_be_able_to_enclose_me"],
	["I'm out of here!", "out_of_here"],
	["Moo! I'll sneak away like sooo...", "sneak_away_like_so_2"],
	["I'll sneak away like sooo... Moohoho", "sneak_away_like_so_3"],
	["Moo! I'll sneak away like sooo...", "sneak_away_like_so_4"],
	["I'll sneak away like sooo...", "sneak_away_like_so_5"],
	["I'll sneak away like sooo... Moohoho", "sneak_away_like_so"],
	["I'll sneak away like sooo... Moohoho", "sneak_away_like_so"],
	[
		"I will first go THIS way and then I will go THAT way and then I'm free!",
		"this_way_that_way_2",
	],
	[
		"I will go THIS way and then I will go THAT way and then I will be free!",
		"this_way_that_way",
	],
	["You can't enclose me, I'm a moose!", "you_cant_enclose_me"],
];

const ENCLOSED_VOICELINES: [string, string][] = [
	[
		"Moo... I don't want to be enclosed... Moo... );",
		"dont_want_to_be_enclosed",
	],
	["I just want to be free... Like a moose!", "free_like_a_moose"],
	["I want to hang out with the other mooses", "hang_out_with_the_others"],
	["Moo... I have been enclosed. Oh no );", "have_been_enclosed"],
	[
		"Moohoho... I just want to be free. Why won't you let me? );",
		"just_want_to_be_free",
	],
	["Why won't you let me be free? Moooo );", "let_me_be_free"],
	["Why won't you let me be go?", "let_me_go"],
	["Moo );", "moo_sad_2"],
	["Moo );", "moo_sad"],
	["I moost be free", "moost_be_free"],
	["Why moost this happen to me?", "moost_this_happen"],
	["Why moost you do this to me?", "moost_you_do_this"],
	["Why must I be enclosed like this?", "must_i_be_enclosed"],
	[
		"A moose is not supposed to be enclosed. A moose is supposed to be free. Free me... Mooo",
		"not_supposed_to_be_enclosed",
	],
	["I want to be freee );", "want_to_be_free"],
	["Moo, you enclosed me );", "you_enclosed_me"],
];

/** @returns the text of the voiceline and the URL of its audio */
export function getMooseVoiceline(isEnclosed: boolean): [string, string] {
	if (Math.random() < 0.01) {
		return ["Testinspelning. Test, testing, testing!", `${AUDIO}test.mp3`];
	}
	const lines = isEnclosed ? ENCLOSED_VOICELINES : FREED_VOICELINES;
	const [text, file] = lines[Math.floor(Math.random() * lines.length)];
	return [text, `${AUDIO}${file}.mp3`];
}
