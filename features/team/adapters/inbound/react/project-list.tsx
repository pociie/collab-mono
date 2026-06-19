import { ProjectCard } from './project-card.js';
import type { ProjectView, ProjectCardClassNames } from './project-card.js';

export type ProjectListClassNames = ProjectCardClassNames & {
  list?: string;
  empty?: string;
};

export function ProjectList({
  projects,
  classNames = {},
}: {
  projects: ProjectView[];
  classNames?: ProjectListClassNames;
}) {
  if (projects.length === 0) {
    return <div className={classNames.empty}>프로젝트 없음</div>;
  }

  return (
    <div className={classNames.list}>
      {projects.map(project => (
        <ProjectCard key={project.id} project={project} classNames={classNames} />
      ))}
    </div>
  );
}
