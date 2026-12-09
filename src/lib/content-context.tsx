"use client";
/** Makes the (admin-editable) course content available to client components. */
import { createContext, useContext } from "react";
import { defaultContent, type CourseContent } from "./content";

const ContentCtx = createContext<CourseContent>(defaultContent);

export function ContentProvider({ content, children }: { content: CourseContent; children: React.ReactNode }) {
  return <ContentCtx.Provider value={content}>{children}</ContentCtx.Provider>;
}

export const useContent = () => useContext(ContentCtx);
