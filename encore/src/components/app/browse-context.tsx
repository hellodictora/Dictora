import { createContext, useContext } from "react";
export const BrowseContext = createContext(false);
export const usePublicBrowse = () => useContext(BrowseContext);
