export interface Account {
  id: string;
  name: string;
  email: string;
  color: string;
  position: number;
  partition: string;
  /** Account picture as a PNG data URL, or '' when unset. */
  avatar: string;
  createdAt: string;
  updatedAt: string;
}

export interface AccountInput {
  name: string;
  email: string;
  color: string;
}

export interface DeleteResult {
  purgedPartitions: string[];
}
