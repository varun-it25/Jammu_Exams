export interface College {
  _id: string;
  code: string;
  name: string;
  nic_name: string;
  img_url: string;
  location: string;
}

export interface CollegesApi {
  loading: boolean;
  statusCode: number;
  success: boolean;
  data: College[] | null;
  error: string;
}