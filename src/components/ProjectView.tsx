import { getNextProject, type Project } from "@/data/projects";
import { loadAirMax270 } from "@/data/smartLineArt";
import { CaseStudyLayout } from "@/components/CaseStudyLayout";
import { GalleryLayout } from "@/components/GalleryLayout";
import { DesigningForDesignersLayout } from "@/components/DesigningForDesignersLayout";
import { NikeCaseLayout } from "@/components/NikeCaseLayout";
import { SplitGalleryLayout } from "@/components/SplitGalleryLayout";
import { NextProject } from "@/components/NextProject";

export async function ProjectView({ project }: { project: Project }) {
  const next = getNextProject(project);
  const shoe =
    project.kind === "gallery" && project.presentation === "designers-case" ? await loadAirMax270() : null;

  return (
    <>
      {project.kind === "case-study" ? (
        <CaseStudyLayout project={project} />
      ) : project.presentation === "nike-case" ? (
        <NikeCaseLayout project={project} />
      ) : project.presentation === "designers-case" ? (
        <DesigningForDesignersLayout project={project} shoe={shoe!} />
      ) : project.presentation === "split" ? (
        <SplitGalleryLayout project={project} />
      ) : (
        <GalleryLayout project={project} />
      )}
      {next.slug !== project.slug &&
        !(
          project.kind === "gallery" &&
          (project.presentation === "split" ||
            project.presentation === "nike-case" ||
            project.presentation === "designers-case")
        ) && <NextProject project={next} />}
    </>
  );
}
