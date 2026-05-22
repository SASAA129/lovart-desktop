export interface Artifact {
  type: string;
  content: string;
}

export interface GenStatusEvent {
  thread_id: string;
  status: string;
  elapsed: number;
}

export interface GenCompleteEvent {
  thread_id: string;
  artifacts: Artifact[];
  text?: string;
}

export interface GenErrorEvent {
  thread_id: string;
  error: string;
}

export interface Credentials {
  access_key: string;
  secret_key: string;
  project_id: string;
}

export interface ModelOption {
  id: string;
  label: string;
  premium?: boolean;
}
