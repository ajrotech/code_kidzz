import { Link } from 'react-router-dom';
import { AdaptiveLearningIcon, AIIcon, CreativeCodingIcon, RoboticsIcon } from './CourseIcons';
import type { Course } from '../data';

const programIcons = {
  coding: CreativeCodingIcon,
  ai: AIIcon,
  robotics: RoboticsIcon,
  adaptive: AdaptiveLearningIcon,
};

const introductions = {
  coding: 'Make playable games with Scratch while learning loops, events, and scores.',
  ai: 'Train an image model, build a chatbot, and learn to use AI thoughtfully.',
  robotics: 'Use sensors, motors, and code to build a robot that moves.',
  adaptive: 'Follow a learning plan paced to what your child is ready to build next.',
};

export default function ProgramCard({ course, details = false }: { course: Course; details?: boolean }) {
  const Icon = programIcons[course.pillar];

  return (
    <article className={`k-program k-program--${course.pillar}`}>
      <div aria-hidden="true" className="k-program-icon"><Icon /></div>
      <div className="k-program-meta"><span>Ages {course.ages.replace('-', '–')}</span><span>{course.duration}</span></div>
      <h3>{course.title}</h3>
      <p>{introductions[course.pillar]}</p>
      {details && <ul className="k-outcomes">{course.outcomes.map(outcome => <li key={outcome}>{outcome}</li>)}</ul>}
      <Link
        className="k-text-link"
        to={`/enroll?course=${course.id}`}
        aria-label={`Book a trial for ${course.title}`}
      >
        Book a trial <span className="k-arrow" aria-hidden="true" />
      </Link>
    </article>
  );
}
