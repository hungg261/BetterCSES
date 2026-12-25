// Shared shapes, referenced from JSDoc. Declarations only: nothing here ends up in the bundle.

export type ScoreStatus = "solved" | "attempted" | "untouched";

export interface ListedProblem {
    /** Numeric task ID, undefined when the item does not link to a task. */
    id: string | undefined;
    /** Link text without surrounding whitespace. */
    title: string;
    /** Link text as rendered. */
    linkText: string;
    url: string;
    topic: string;
    status: ScoreStatus;
    solved: boolean;
    solvers: number;
    acRate: number;
    /** Markup of the original list item, used to rebuild it. */
    html: string;
    tags: string[];
}

export interface Topic {
    heading: HTMLElement;
    taskList: HTMLElement;
    /** Position of the heading among all <h2> elements, used for its anchor. */
    headingIndex: number;
    title: string;
    problems: ListedProblem[];
}

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export interface StorageArea {
    get(keys: string[]): Promise<Record<string, unknown>>;
    set(items: Record<string, unknown>): Promise<void>;
}

export interface ProblemMetadataRepository {
    getTags(problemId: string): Promise<string[]>;
    getTips(problemId: string): Promise<string[]>;
}

export interface Preferences {
    language?: string;
    option?: string;
}

export interface PreferencesRepository {
    load(): Promise<Preferences>;
    saveLanguage(language: string): Promise<void>;
    saveOption(option: string): Promise<void>;
}

export interface Settings {
    quickSubmit: boolean;
    tags: boolean;
    tips: boolean;
    /** The language box in the problem sidebar. */
    translation: boolean;
    /** "off", or the code of the language every task is translated to. */
    translateTo: string;
    submitShortcut: boolean;
    /** What Tab types in Quick Submit: "4" or "2" spaces, or "tab". */
    indent: string;
    problemNavigation: boolean;
    backToTop: boolean;
    dashboardOpen: boolean;
    flatList: boolean;
    flatSort: string;
}

export interface SettingsRepository {
    load(): Promise<Settings>;
    save(patch: Partial<Settings>): Promise<void>;
}

export interface SettingsStore {
    get(): Readonly<Settings>;
    /** Reads the stored settings again and announces them. */
    load(): Promise<void>;
    /** Never rejects: a change that cannot be saved still applies to this page. */
    set(patch: Partial<Settings>): Promise<void>;
    /** Returns a function that stops the announcements. */
    subscribe(listener: (settings: Readonly<Settings>) => void): () => void;
}

export interface OriginalViewRepository {
    keep(pathname: string): void;
    /** Whether that was asked for this page; asking lasts for one load. */
    take(pathname: string): boolean;
}

export interface TranslationClient {
    translate(text: string, targetLanguage: string): Promise<string>;
}

export interface Submission {
    csrfToken: string;
    problemId: string;
    language: string;
    /** null when the page has no option to send. */
    option: string | null;
    file: Blob;
}

export interface SubmitLanguage {
    value: string;
    label: string;
    /** Choices of the Option field, empty when the language has none. */
    options: string[];
    defaultOption: string | null;
}

/** What the submit page of one problem offers. */
export interface SubmitForm {
    csrfToken: string;
    languages: SubmitLanguage[];
}

export interface SubmissionClient {
    /** null when the page is not there, as for a signed-out visitor, or cannot be read. */
    loadForm(problemId: string): Promise<SubmitForm | null>;
    submit(submission: Submission): Promise<Response>;
}

export interface DraftRepository {
    load(problemId: string): string;
    save(problemId: string, code: string): void;
}

/** Everything the content-script features need from the outside world. */
export interface Services {
    window: Window;
    document: Document;
    url: string;
    pathname: string;
    navigate(url: string): void;
    reload(): void;
    confirm(message: string): boolean;
    copyText(text: string): Promise<void>;
    random(): number;
    metadata: ProblemMetadataRepository;
    preferences: PreferencesRepository;
    drafts: DraftRepository;
    settings: SettingsStore;
    originalView: OriginalViewRepository;
    translator: TranslationClient;
    submissions: SubmissionClient;
}
