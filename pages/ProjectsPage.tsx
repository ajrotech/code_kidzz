import KidexIcon from '../components/KidexIcon';
import { Link } from 'react-router-dom';
import { pillars, VIDEOS, projectVideos } from '../data';

export default function ProjectsPage() {
  return (
    <div className="k-page k-inner">
      <section className="k-page-heading">
        <h1>Student projects</h1>
        <p>Watch games and stories built by young creators in KIDEX classes.</p>
      </section>
      <div className="k-project-grid">
        {projectVideos.map(project => (
          <article className="k-project-tile" id={project.id} key={project.id}>
            <video src={project.video} poster={project.poster} controls playsInline preload="none" aria-label={project.title} />
            <div className="k-project-copy">
              <p className="k-label">{pillars.find(pillar => pillar.key === project.pillar)?.label}</p>
              <h2>{project.title}</h2>
              <p>{project.description}</p>
            </div>
          </article>
        ))}
      </div>
      <section className="k-showcase" aria-labelledby="showcase-title">
        <div><h2 id="showcase-title">Watch a class in action</h2><p>See what a KIDEX class looks like before requesting a trial.</p><Link className="k-text-link" to="/services">Explore programs <KidexIcon name="arrow" /></Link></div>
        <video src={VIDEOS.demo} poster="/images/projects/demo.webp" controls playsInline preload="none" aria-label="KIDEX class demo" />
      </section>
      <section className="k-showcase" aria-labelledby="eid-title">
        <h2 id="eid-title">Eid Special showcase</h2>
        <video src={VIDEOS.eidSpecial} poster="/images/projects/eid-special.webp" controls playsInline preload="none" aria-label="Eid Special showcase" />
      </section>
    </div>
  );
}
