export interface Paper {
  _id: string;
  code: string;
  col_code?: string;
  uni_code?: string;
  sub_code: string;
  sub_name: string;
  semester: string | number;
  acd_year: string | number;
  included?: string;
  exam_type: string;
  file_url: string;
  preview_url: string;
  downloads?: number;
  views?: number;
}

export interface PapersListResponse {
  papers: Paper[];
  total: number;
}

export type PapersData = Paper[] | PapersListResponse;

export interface PapersApiState {
  loading: boolean;
  statusCode: number;
  success: boolean;
  data: PapersData | null;
  error: string;
}
