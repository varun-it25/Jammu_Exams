export interface Paper {
  _id: string;
  code: string;
  sub_code: string;
  sub_name: string;
  semester: string | number;
  acd_year: string;
  included?: string;
  exam_type: string;
  file_url: string;
  preview_url: string;
}

export interface PapersApiState {
  loading: boolean;
  statusCode: number;
  success: boolean;
  data: Paper[] | null;
  error: string;
}