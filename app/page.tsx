import Experience from "@/components/Experience";
import StreamPanel from "@/components/StreamPanel";
import { map, method } from "@/lib/site";
import { getSite, photoUrl } from "@/lib/supabase";

type PanelProps = {
  id: string;
  side: "left" | "right";
  className?: string;
  children: React.ReactNode;
};

/** One scroll stop. The camera in components/scene/Rig.tsx has a matching keyframe per section, in order. */
function Panel({ id, side, className = "", children }: PanelProps) {
  return (
    <section className={`panel ${side} ${className}`} data-panel>
      <span id={id} className="anchor" />
      <div className="pin" data-pin>
        <div className="copy">{children}</div>
      </div>
    </section>
  );
}

export default async function Home() {
  const { settings: info, streams, teachers } = await getSite();
  const cards = teachers.map((t) => ({ ...t, photo: t.photo && photoUrl(t.photo) }));
  return (
    <>
      <header className="bar">
        <a href="#top" className="brand" aria-label="Montana LearnHub, back to top">
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, nothing to optimise */}
          <img src="/logo-mark.svg" alt="" width={44} height={45} />
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, nothing to optimise */}
          <img src="/logo-word.svg" alt="" width={106} height={36} />
        </a>
        {/* data-nav names the sections each link stands for; Experience marks the one in view with aria-current. */}
        <nav aria-label="Main">
          <a href="#about" data-nav="about">About</a>
          <a href={`#${streams[0]?.slug ?? "physical-science"}`} data-nav="streams">Streams</a>
          <a href="#teaching" data-nav="teaching">Teaching</a>
          <a href="#director" data-nav="director">Director</a>
          <a href="#contact" data-nav="contact" className="nav-cta">Contact</a>
        </nav>
        <i className="progress" data-progress />
      </header>

      <Experience streams={streams} directorPhoto={info.director_photo && photoUrl(info.director_photo)}>
        <Panel id="top" side="left" className="hero">
          <h1>Learn smart. Score higher.</h1>
          <p>A/L classes for Science, Commerce, Technology and Arts students. Scroll to walk inside.</p>
          <div className="actions">
            <a className="btn" href="#physical-science">Find your stream</a>
            <a className="btn ghost" href="#contact">Contact us</a>
          </div>
        </Panel>

        <Panel id="about" side="right">
          <h2>{info.about_heading}</h2>
          <p>{info.about_body}</p>
          <dl className="aims">
            {info.vision && <div><dt>Our vision</dt><dd>{info.vision}</dd></div>}
            {info.mission && <div><dt>Our mission</dt><dd>{info.mission}</dd></div>}
          </dl>
        </Panel>

        {streams.map((s, i) => (
          <StreamPanel
            key={s.slug}
            index={i}
            slug={s.slug}
            name={s.name}
            line={s.line}
            subjects={s.subjects.map((x) => ({
              ...x,
              teachers: cards
                .filter((t) => t.subjects.includes(x.id))
                .map(({ id, name, degree, bio, photo }) => ({ id, name, degree, bio, photo })),
            }))}
          />
        ))}

        <Panel id="teaching" side="right">
          <h2>How a unit runs</h2>
          <ol className="method">
            {method.map((m) => (
              <li key={m.title}>
                <h3>{m.title}</h3>
                <p>{m.text}</p>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel id="director" side="left">
          <h2>{info.director_name || "Meet our director"}</h2>
          <p className="role">{info.director_role}</p>
          <p>{info.director_message}</p>
        </Panel>

        <Panel id="contact" side="right">
          <h2>Start your A/L with us</h2>
          <p>Ask about timetables, fees and the next intake.</p>
          <dl className="contact">
            {info.phone && <div><dt>Phone</dt><dd><a href={`tel:${info.phone.replaceAll(" ", "")}`}>{info.phone}</a></dd></div>}
            {info.email && <div><dt>Email</dt><dd><a href={`mailto:${info.email}`}>{info.email}</a></dd></div>}
            {info.address && <div><dt>Address</dt><dd>{info.address}</dd></div>}
          </dl>
          <iframe
            className="map"
            src={map.embed}
            title="Map showing Montana Institute, Gampaha"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
          <div className="actions">
            <a className="btn" href={map.link} target="_blank" rel="noopener">Get directions</a>
            {info.whatsapp && <a className="btn ghost" href={`https://wa.me/${info.whatsapp}`}>WhatsApp us</a>}
          </div>
        </Panel>
      </Experience>
    </>
  );
}
