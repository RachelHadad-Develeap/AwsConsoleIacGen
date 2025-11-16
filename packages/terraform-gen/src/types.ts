export interface AWSEvent {
  service: string;
  action: string;
  params: Record<string, any>;
  timestamp?: number;
}

export interface HCLResult {
  hcl: string;
  resourceName?: string;
}

export type ServiceMapper = (action: string, params: Record<string, any>) => HCLResult | null;
