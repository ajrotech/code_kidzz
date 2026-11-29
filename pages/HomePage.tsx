import { Link } from 'react-router-dom';
import ProgramCard from '../components/ProgramCard';
import { courses, faqs, projectVideos } from '../data';

export default function HomePage() {
  return (
    <div className="k-page k-home">
      <section className="k-hero" aria-labelledby="home-title">
        <div className="k-hero-content">
          <p className="k-label k-hero-label"><span aria-hidden="true" /> Live STEM classes for ages 6–16</p>
          <h1 id="home-title">Big ideas.<br /><span>Built by kids.</span></h1>
          <p className="k-hero-description">Build a game, train an AI model, or bring a robot to life. Hands-on classes help kids learn by making something of their own.</p>
          <div className="k-actions">
            <Link className="primary-btn" to="/enroll">Book a free trial <span className="k-arrow" aria-hidden="true" /></Link>
            <Link className="secondary-btn" to="/services">Explore programs</Link>
          </div>
          <p className="k-hero-note">Beginner-friendly <span aria-hidden="true">·</span> Live guidance</p>
        </div>
        <div className="k-hero-media">
          <img src="/images/kidex-learning.webp" alt="Two children working together on a small robotics project" width="1200" height="800" fetchPriority="high" />
        </div>
      </section>

      <section className="k-section" aria-labelledby="programs-heading">
        <div className="k-section-head">
          <div>
            <h2 id="programs-heading">Find a program</h2>
          </div>
          <Link className="k-text-link" to="/services">View all programs <span className="k-arrow" aria-hidden="true" /></Link>
        </div>
        <div className="k-program-grid">
          {courses.map(course => <ProgramCard key={course.id} course={course} />)}
        </div>
      </section>

      <section className="k-section" aria-labelledby="projects-heading">
        <div className="k-section-head">
          <div><h2 id="projects-heading">Made by young creators</h2><p>See the games and stories students build in class.</p></div>
          <Link className="k-text-link" to="/projects">See student projects <span className="k-arrow" aria-hidden="true" /></Link>
        </div>
        <div className="k-project-grid">
          {projectVideos.map(project => (
            <Link className="k-project-preview" to={`/projects#${project.id}`} key={project.id}>
              <img src={project.poster} alt="" width="640" height="360" loading="lazy" />
              <div><strong>{project.title}</strong><span className="k-arrow" aria-hidden="true" /></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="k-section k-faq" aria-labelledby="faq-heading">
        <div><h2 id="faq-heading">Questions parents ask</h2><Link className="k-text-link" to="/contact">Ask us a question <span className="k-arrow" aria-hidden="true" /></Link></div>
        <div className="k-faq-list">
          {faqs.map(faq => (
            <details key={faq.question}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="k-final" aria-labelledby="next-heading">
        <div><h2 id="next-heading">Start with a free class</h2><p>Tell us what your child is interested in and we’ll help you choose a trial.</p></div>
        <Link className="primary-btn" to="/enroll">Book a free trial <span className="k-arrow" aria-hidden="true" /></Link>
      </section>
    </div>
  );
}
