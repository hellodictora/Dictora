export type DesignAct = {
  id: string;
  cat: string;
  name: string;
  line?: string;
  hood: string;
  rating: number;
  headline: string;
  bio: string;
  elite?: boolean;
  perGuest?: boolean;
  responds?: string;
  photo: string;
  included?: string[];
  pkgs: { name: string; hours: number; price: number }[];
  reviewItems?: { text: string }[];
};

export const ACTS: DesignAct[];
