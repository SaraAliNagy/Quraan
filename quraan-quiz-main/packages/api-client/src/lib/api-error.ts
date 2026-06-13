import axios, { type AxiosError } from "axios";

/**
 * Normalized API error shape for UI consumption.
 */
export type ApiError = {
  message: string;
  status?: number;
  errorCode?: string;
  details?: unknown;
};

export const toApiError = (error: unknown): ApiError => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{
      message?: string;
      error?: string;
      errorCode?: string;
    }>;
    const responseData = axiosError.response?.data;
    return {
      message:
        responseData?.message ??
        responseData?.error ??
        axiosError.message ??
        "Request failed",
      status: axiosError.response?.status,
      errorCode: responseData?.errorCode,
      details: responseData,
    };
  }

  if (error instanceof Error) {
    return { message: error.message };
  }

  return { message: "Unknown error" };
};
