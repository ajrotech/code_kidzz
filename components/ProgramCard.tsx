import KidexIcon from './KidexIcon';
import { Link } from 'react-router-dom';
import type { Course } from '../data';

const introductions = {
  coding: 'Make playable games with Scratch while learning loops, events, and scores.',
  ai: 'Train an image model, build a chatbot, and learn to use AI thoughtfully.',
  robotics: 'Use sensors, motors, and code to build a robot that moves.',
  adaptive: 'Follow a learning plan paced to what your child is ready to build next.',
};

export default function ProgramCard({ course, details = false }: { course: Course; details?: boolean }) {
  return (
    <article className={`k-program k-program--${course.pillar}`}>
      <div className="k-program-art">
        <img src={`/images/programs/${course.pillar}.webp`} width="800" height="514" alt="" loading="lazy" />
      </div>
      <div className="k-program-body">
        <div className="k-program-meta">
          <span><KidexIcon name="age" /> Ages {course.ages.replace('-', '–')}</span>
          <span><KidexIcon name="clock" /> {course.duration}</span>
        </div>
        <h3>{course.title}</h3>
        <p>{introductions[course.pillar]}</p>
        {details && <ul className="k-outcomes">{course.outcomes.map(outcome => <li key={outcome}>{outcome}</li>)}</ul>}
        <Link
          className="k-text-link"
          to={`/enroll?course=${course.id}`}
          aria-label={`Request a trial for ${course.title}`}
        >
          Request a trial <KidexIcon name="arrow" />
        </Link>
      </div>
    </article>
  );
}
