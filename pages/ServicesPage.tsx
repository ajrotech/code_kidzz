import KidexIcon from '../components/KidexIcon';
import { useSearchParams, Link } from 'react-router-dom';
import ProgramCard from '../components/ProgramCard';
import { courses } from '../data';

const filters = [
  { key: 'all', label: 'All programs' },
  { key: 'classes', label: 'Weekly classes' },
  { key: 'camps', label: 'STEM camps' },
] as const;

export default function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const format = searchParams.get('format');
  const filter = format === 'camps' || format === 'classes' ? format : 'all';

  function setFilter(next: typeof filters[number]['key']) {
    if (next === filter) return;
    setSearchParams(previous => {
      const params = new URLSearchParams(previous);
      if (next === 'all') params.delete('format');
      else params.set('format', next);
      return params;
    }, { preventScrollReset: true });
  }

  const visibleCourses = courses.filter(course => filter === 'all' || course.format === filter || course.format === 'both');

  return (
    <div className="k-page k-inner">
      <section className="k-page-heading">
        <h1>STEM programs</h1>
        <p>Compare ages, duration, and what your child will build. Choose a weekly class or a shorter STEM camp.</p>
      </section>
      <section aria-labelledby="program-list-title">
        <h2 className="visually-hidden" id="program-list-title">Browse programs</h2>
        <div className="k-filter" role="group" aria-label="Filter by program format">
          {filters.map(({ key, label }) => (
            <button key={key} type="button" aria-pressed={key === filter} onClick={() => setFilter(key)}>{label}</button>
          ))}
        </div>
        <p className="visually-hidden" role="status">{visibleCourses.length} programs</p>
        <div className="k-program-grid k-program-grid--catalog">
          {visibleCourses.map(course => <ProgramCard course={course} key={course.id} details />)}
        </div>
      </section>
      <section className="k-final">
        <div><h2>Choosing a first class?</h2><p>Tell us your child’s age and interests. We can help you find a starting point.</p></div>
        <Link className="primary-btn" to="/contact">Contact us <KidexIcon name="arrow" /></Link>
      </section>
    </div>
  );
}
