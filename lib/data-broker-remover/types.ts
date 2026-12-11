export interface UserDetails {
  name: string;
  street: string;
  city: string;
  country: string;
  postcode: string;
  templateType?: "standard" | "gdpr";
}

export interface DataBroker {
  name: string;
  email: string;
}

export interface BrokerWithDetails {
  id: number;
  name: string;
  email: string | null;
  webFormUrl: string | null;
  region: string;
  category: string;
  active: boolean;
}

export interface SendEmailsResponse {
  success: boolean;
  error?: string;
}

export interface TrackingEntry {
  id: number;
  brokerName: string;
  sentAt: string;
  status: string;
  responseDate: string | null;
  notes: string | null;
}

