import { DOMAINS } from "../domains";
import type { DomainCode } from "../types";
import {
  CONTRASTING_DOMAINS,
  type DataBlock,
  type ExplorationTask,
  type PathwayBridge,
  type TaskStep,
} from "../work-samples/types";

export interface V32TaskInput {
  id: string;
  domainCode: DomainCode;
  subDomainTag: string;
  cognitiveMode: string;
  estimatedMinutes?: number;
  title: string;
  coreFriction: string;
  openingFraming: string;
  safetyDisclaimer: string | null;
  scenarioIntro: string;
  dataBlocks: DataBlock[];
  steps: TaskStep[];
  frictionQuestion: string;
  positivePolar: string;
  negativePolar: string;
  energizedLabel: string;
  neutralLabel?: string;
  drainedLabel: string;
  disconfirmationInsight: string;
  microNextStep: string;
  pathwayBridge: PathwayBridge;
  parentSummarySnippet: string;
}

/**
 * Ham dung chuan hoa cho 25 ca Workstation v3.2:
 * - Tu dong khoa `academic_only` & `vocationalPath = null` cho nhom Y te & Xa hoi.
 * - Dam bao du `frictionPolarChoices` + `frictionConfig` + `schemaVersion: 2`.
 */
export function buildV32DeepTask(input: V32TaskInput): ExplorationTask {
  const domain = DOMAINS.find((d) => d.code === input.domainCode);
  const isAcademicOnly = Boolean(domain?.academicOnly);

  return {
    id: input.id,
    version: 1,
    active: true,
    schemaVersion: 2,
    cognitiveMode: input.cognitiveMode,
    format: "deep",
    domainCode: input.domainCode,
    subDomainTag: input.subDomainTag,
    track: isAcademicOnly ? "academic_only" : "shared",
    estimatedMinutes: input.estimatedMinutes ?? 18,
    title: input.title,
    coreFriction: input.coreFriction,
    openingFraming: input.openingFraming,
    safetyDisclaimer: input.safetyDisclaimer,
    scenarioIntro: input.scenarioIntro,
    contrastingDomainCodes: CONTRASTING_DOMAINS[input.domainCode],
    dataBlocks: input.dataBlocks,
    steps: input.steps,
    frictionPrompt: input.frictionQuestion,
    frictionPolarChoices: {
      positiveLabel: input.positivePolar,
      negativeLabel: input.negativePolar,
    },
    frictionConfig: {
      question: input.frictionQuestion,
      options: [
        {
          id: "energized",
          label: input.energizedLabel,
          fitWeight: 2,
          mappedTolerance: 5,
        },
        {
          id: "neutral",
          label: input.neutralLabel ?? "Làm được bình thường nhưng chưa thấy thật sự cuốn",
          fitWeight: 0,
          mappedTolerance: 3,
        },
        {
          id: "drained",
          label: input.drainedLabel,
          fitWeight: -2,
          mappedTolerance: 1,
        },
      ],
    },
    postTaskLoop: {
      disconfirmationInsight: input.disconfirmationInsight,
      microNextStep: input.microNextStep,
      pathwayBridge: {
        ...input.pathwayBridge,
        vocationalPath: isAcademicOnly ? null : input.pathwayBridge.vocationalPath,
      },
      parentSummarySnippet: input.parentSummarySnippet,
    },
  };
}
