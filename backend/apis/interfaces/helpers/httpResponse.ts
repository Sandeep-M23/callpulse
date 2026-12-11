// Input to httpResponse; every field has a default
export interface ResponsePayload {
  status?: number;
  message?: string;
  data?: any;
}

// The JSON envelope every API response uses
export interface ResponseObject {
  status: number;
  message: string;
  data?: any;
}
