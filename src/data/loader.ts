import { readFileSync } from "fs";
import { join } from "path";
import { parse } from "yaml";

export type {
  App,
  WorkItem,
  ProjectItem,
  SemesterItem,
  BlogItem,
  Profile,
  TimelineData,
};

interface Profile {
  name: string;
  given_name: string;
  family_name: string;
  goes_by?: string;
  alternate_names: string[];
  job_title: string;
  employer: string;
  employer_url?: string;
  team_focus?: string;
  team?: string;
  location: string;
  summary: string;
  education: {
    school: string;
    school_url?: string;
    short?: string;
    degree?: string;
    start: string;
    end: string;
  };
  work_languages?: string[];
  skills: string[];
  side_project_stack?: string[];
  background?: string[];
  links: Record<string, string>;
  contact?: string;
  open_to?: string;
}

interface App {
  emoji: string;
  name: string;
  url: string;
  confirm?: string; // if set, show this message before navigating
}

interface WorkItem {
  title: string;
  desc: string;
  date: string;
  end: string; // date string or "present"
}

interface ProjectItem {
  name: string;
  desc: string;
  link: string;
  keywords: string[];
  date: string;
  archived?: boolean;
  difficulty?: number; // 1–4, rendered as phone signal bars
}

interface SemesterItem {
  semester: string;
  date: string;
  classes: {
    name: string;
    code: string;
    professor: string;
    difficulty: number;
  }[];
}

interface BlogItem {
  title: string;
  desc: string;
  url: string;
  date: string;
}

interface TimelineData {
  profile: Profile;
  apps: App[];
  work: WorkItem[];
  projects: ProjectItem[];
  school_projects: ProjectItem[];
  school: SemesterItem[];
  blog: BlogItem[];
}

export function loadTimelineData(): TimelineData {
  const file = readFileSync(
    join(process.cwd(), "src/data/timeline.yaml"),
    "utf-8"
  );
  return parse(file) as TimelineData;
}
