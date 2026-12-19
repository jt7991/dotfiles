import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
	formatSkillsForPrompt,
	getAgentDir,
	getSettingsListTheme,
	type ExtensionAPI,
	type Skill,
} from "@earendil-works/pi-coding-agent";
import { Container, type SettingItem, SettingsList, Text } from "@earendil-works/pi-tui";

const CONFIG_PATH = join(getAgentDir(), "skill-auto.json");

type SkillAutoConfig = {
	overrides?: Record<string, boolean>;
};

function readOverrides(): Map<string, boolean> {
	try {
		const config = JSON.parse(readFileSync(CONFIG_PATH, "utf8")) as SkillAutoConfig;
		return new Map(
			Object.entries(config.overrides ?? {}).filter((entry): entry is [string, boolean] => typeof entry[1] === "boolean"),
		);
	} catch {
		return new Map();
	}
}

function writeOverrides(overrides: Map<string, boolean>): void {
	mkdirSync(dirname(CONFIG_PATH), { recursive: true });
	writeFileSync(
		CONFIG_PATH,
		`${JSON.stringify({ overrides: Object.fromEntries([...overrides].sort(([left], [right]) => left.localeCompare(right))) }, null, 2)}\n`,
		"utf8",
	);
}

function isAuto(skill: Skill, overrides: Map<string, boolean>): boolean {
	return overrides.get(skill.name) ?? !skill.disableModelInvocation;
}

function applyOverrides(skills: Skill[], overrides: Map<string, boolean>): Skill[] {
	return skills.map((skill) => ({
		...skill,
		disableModelInvocation: !isAuto(skill, overrides),
	}));
}

function replaceSkillsInPrompt(prompt: string, originalSkills: Skill[], effectiveSkills: Skill[]): string {
	const originalBlock = formatSkillsForPrompt(originalSkills);
	const effectiveBlock = formatSkillsForPrompt(effectiveSkills);

	if (originalBlock === effectiveBlock) {
		return prompt;
	}

	if (originalBlock && prompt.includes(originalBlock)) {
		return prompt.replace(originalBlock, effectiveBlock);
	}

	if (!originalBlock && effectiveBlock) {
		const dateMarker = "\nCurrent date:";
		const dateIndex = prompt.lastIndexOf(dateMarker);
		return dateIndex === -1
			? `${prompt}${effectiveBlock}`
			: `${prompt.slice(0, dateIndex)}${effectiveBlock}${prompt.slice(dateIndex)}`;
	}

	return prompt;
}

export default function skillAutoExtension(pi: ExtensionAPI): void {
	const overrides = readOverrides();

	pi.on("before_agent_start", (event) => {
		const skills = event.systemPromptOptions.skills ?? [];
		if (skills.length === 0) {
			return;
		}

		return {
			systemPrompt: replaceSkillsInPrompt(event.systemPrompt, skills, applyOverrides(skills, overrides)),
		};
	});

	pi.registerCommand("skills-auto", {
		description: "Choose which skills the model can invoke automatically",
		handler: async (_args, ctx) => {
			if (ctx.mode !== "tui") {
				ctx.ui.notify("/skills-auto requires TUI mode", "error");
				return;
			}

			const skills = [...(ctx.getSystemPromptOptions().skills ?? [])].sort((left, right) =>
				left.name.localeCompare(right.name),
			);

			if (skills.length === 0) {
				ctx.ui.notify("No skills are loaded", "warning");
				return;
			}

			const skillsByName = new Map(skills.map((skill) => [skill.name, skill]));
			const items: SettingItem[] = skills.map((skill) => ({
				id: skill.name,
				label: skill.name,
				currentValue: isAuto(skill, overrides) ? "auto" : "manual only",
				values: ["auto", "manual only"],
			}));

			await ctx.ui.custom((tui, theme, _keybindings, done) => {
				const container = new Container();
				container.addChild(new Text(theme.fg("accent", theme.bold("Automatic Skill Invocation")), 1, 1));

				const settingsList = new SettingsList(
					items,
					Math.min(items.length + 2, 18),
					getSettingsListTheme(),
					(name, value) => {
						const skill = skillsByName.get(name);
						if (!skill) {
							return;
						}

						const auto = value === "auto";
						const frontmatterDefault = !skill.disableModelInvocation;
						if (auto === frontmatterDefault) {
							overrides.delete(name);
						} else {
							overrides.set(name, auto);
						}
						writeOverrides(overrides);
						tui.requestRender();
					},
					() => done(undefined),
					{ enableSearch: true },
				);

				container.addChild(settingsList);

				return {
					render: (width: number) => container.render(width),
					invalidate: () => container.invalidate(),
					handleInput: (data: string) => {
						settingsList.handleInput?.(data);
						tui.requestRender();
					},
				};
			});
		},
	});
}
