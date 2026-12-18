import { Orbit, preload, ModelLayer } from "./orbit";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { stage, url } from "./stage";
gsap.registerPlugin(ScrollTrigger);
const points = [
  0, 30, 55, 80, 114, 147, 180, 230, 280, 340, 400, 440, 480, 500, 525, 550,
  575, 600, 620, 680, 712, 735, 757, 780, 800, 900,
];
const scenes = [
  1, 2, 17, 1, 3, 7, 2, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 19, 20, 14, 15,
  16, 18,
];
const chapters = [0, 3, 6, 8, 10, 12, 18, 19, 24];
const names = [
  "Arrival",
  "Before & after",
  "Façade & terrace",
  "Guest lounge",
  "Reception & stair",
  "Upper floor",
  "Balcony",
  "Cutaways & plans",
  "Side street",
];
const lao = [
  "ມາຮອດ",
  "ກ່ອນ ແລະ ຫຼັງ",
  "ໜ້າເຮືອນ ແລະ ລະບຽງ",
  "ຫ້ອງຮັບແຂກ",
  "ບ່ອນຕ້ອນຮັບ ແລະ ຂັ້ນໄດ",
  "ຊັ້ນເທິງ",
  "ລະບຽງ",
  "ຮູບຕັດ ແລະ ແຜນຜັງ",
  "ຖະໜົນຂ້າງເຮືອນ",
];
const english = [
  "",
  "Front façade",
  "Street corner",
  "Guest lounge",
  "Café & bar",
  "Reception & stair",
  "Lobby",
  "Upper corridor",
  "Room R1",
  "Room R2",
  "Room R3",
  "Room R4",
  "Bathroom",
  "Balcony",
  "Ground floor plan",
  "Upper floor plan",
  "Section",
  "Above Ban Aphay",
  "Side street",
  "Ground floor",
  "Upper floor",
];
const local = [
  "",
  "ໜ້າເຮືອນ",
  "ຫົວມຸມຖະໜົນ",
  "ຫ້ອງຮັບແຂກ",
  "ຮ້ານກາເຟ",
  "ບ່ອນຕ້ອນຮັບ",
  "ໂຖງທາງເຂົ້າ",
  "ທາງຍ່າງຊັ້ນເທິງ",
  "ຫ້ອງ R1",
  "ຫ້ອງ R2",
  "ຫ້ອງ R3",
  "ຫ້ອງ R4",
  "ຫ້ອງນ້ຳ",
  "ລະບຽງ",
  "ແຜນຜັງຊັ້ນລຸ່ມ",
  "ແຜນຜັງຊັ້ນເທິງ",
  "ຮູບຕັດ",
  "ບ້ານອາໄພ",
  "ຖະໜົນຂ້າງເຮືອນ",
  "ຊັ້ນລຸ່ມ",
  "ຊັ້ນເທິງ",
];
const clamp = (x) => Math.max(0, Math.min(1, x));
const number = (n) => String(n).padStart(2, "0");
const mobile = matchMedia("(max-width: 760px)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const roomPins = [
  [53, 70, 13],
  [53, 54, 14],
  [56, 23, 15],
  [41, 23, 16],
];
const groundPins = [
  [52, 67, 8],
  [45, 46, 9],
  [42, 82, 10],
  [44, 20, 11],
];
function Logo() {
  return (
    <svg
      viewBox="0 0 64 64"
      width="55"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
    >
      <path d="M2 11Q6 19 12 18H52Q58 19 62 11M6 16L15 5H49L58 16M14 5L12 2M50 5L52 2M10 18V58H54V18M6 37H58M7 40H57M6 58H58M14 37V21H25V37M39 37V21H50V37M29 37V21H35V37M10 29H54M15 58V44H24V58M40 58V44H49V58M29 58V43H35V58" />
      {Array.from({ length: 13 }, (_, i) => (
        <path key={i} d={"M" + (14 + i * 3) + " 29v8"} />
      ))}
    </svg>
  );
}
function Enquiry({ t, room }) {
  const [summary, set] = useState(null),
    previous = useRef({}),
    [start, date] = useState("");
  return (
    <>
      <small>DEMO · BAN APHAY LPB HOTEL</small>
      <h2>{t("Stay enquiry", "ສອບຖາມຫ້ອງພັກ")}</h2>
      {summary ? (
        <div aria-live="polite">
          <p>
            {summary.room} · {summary.guests}{" "}
            {t(summary.guests === "1" ? "guest" : "guests", "ຄົນ")}
          </p>
          <p>
            {summary.arrival} — {summary.departure}
          </p>
          <button className="solid" onClick={() => set(null)}>
            {t("Edit enquiry", "ແກ້ໄຂ")}
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            previous.current = Object.fromEntries(new FormData(e.target));
            set(previous.current);
          }}
        >
          <label>
            {t("Room", "ຫ້ອງ")}
            <select name="room" defaultValue={previous.current.room || room}>
              {[1, 2, 3, 4].map((n) => (
                <option key={n}>R{n}</option>
              ))}
            </select>
          </label>
          <label>
            {t("Guests", "ຈຳນວນແຂກ")}
            <select name="guests" defaultValue={previous.current.guests}>
              <option>1</option>
              <option>2</option>
            </select>
          </label>
          <label>
            {t("Arrival", "ວັນເຂົ້າພັກ")}
            <input
              type="date"
              name="arrival"
              required
              value={start}
              onChange={(e) => date(e.target.value)}
            />
          </label>
          <label>
            {t("Departure", "ວັນອອກ")}
            <input
              type="date"
              name="departure"
              defaultValue={previous.current.departure}
              required
              min={
                start
                  ? new Date(Date.parse(start) + 86400000)
                      .toISOString()
                      .slice(0, 10)
                  : undefined
              }
            />
          </label>
          <button className="solid">{t("Review enquiry", "ກວດຄືນ")} ↗</button>
        </form>
      )}
      <p>
        {t("Demo only. Nothing is sent or saved.", "ສາທິດເທົ່ານັ້ນ ບໍ່ສົ່ງ ຫຼື ບັນທຶກຂໍ້ມູນ")}
      </p>
    </>
  );
}
function App() {
  const [isLao, language] = useState(false),
    t = (a, b) => (isLao ? b : a);
  const labels = t(english, local),
    titles = t(names, lao);
  const [orbit, enter] = useState(false);
  const entry = useRef();
  useEffect(() => {
    preload();
  }, []);
  function leave() {
    enter(false);
    requestAnimationFrame(() => entry.current?.focus({ preventScroll: true }));
  }
  const [mode, open] = useState(""),
    [panel, toggle] = useState(false),
    [pos, move] = useState(0),
    [phone, setPhone] = useState(mobile.matches);
  const [grade, adjust] = useState(3),
    [ev, expose] = useState(0),
    [temp, warm] = useState(3500),
    [manual, drag] = useState(null);
  const [pointer, point] = useState([0, 0]),
    [light, illuminate] = useState(0),
    [motion, reduce] = useState(reduced.matches);
  const canvas = useRef(),
    draw = useRef(),
    scroll = useRef(),
    dialog = useRef(),
    back = useRef();
  const i = Math.min(
      24,
      points.findLastIndex((n) => n <= pos),
    ),
    id = scenes[i],
    chapter = chapters.findLastIndex((n) => n <= i);
  const f = phone
      ? clamp(scrollY / innerHeight - i + 0.5)
      : clamp((pos - points[i]) / (points[i + 1] - points[i])),
    compare = chapter === 1,
    cut = i === 19,
    plan = id === 14 || id === 15;
  const split =
    manual ??
    100 *
      (phone
        ? cut
          ? f
          : 1 - f
        : cut
          ? clamp(f * 1.25)
          : 0.92 * clamp(f * 6) * (1 - clamp((f - 0.18) * 1.8)));
  const blend = i === 24 || phone || cut ? 0 : clamp((f - 0.56) / 0.44);
  const levels = t(
    ["Model", "Materials", "Light", "Photo", "Atmosphere"],
    ["ແບບຈຳລອງ", "ວັດສະດຸ", "ແສງ", "ພາບ", "ບັນຍາກາດ"],
  );
  const gradeName = levels[Math.round(grade)];
  function go(index) {
    enter(false);
    open("");
    scroll.current.start();
    const target = phone
      ? document.getElementById("s" + index)
      : Math.ceil((points[index] * innerHeight) / 100) + Number(index > 0);
    scroll.current.scrollTo(target, {
      duration: motion ? 0 : 1.45,
      immediate: motion,
      force: true,
    });
  }
  useEffect(() => {
    const lenis = (scroll.current = new Lenis({
      autoRaf: true,
      smoothWheel: !motion,
      lerp: 0.095,
    }));
    const trigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: () => {
        drag(null);
        move(
          phone
            ? points[Math.min(24, Math.floor(scrollY / innerHeight + 0.5))] +
                scrollY / 1e6
            : (scrollY * 100) / innerHeight,
        );
      },
    });
    const resize = () => {
      setPhone(mobile.matches);
      reduce(reduced.matches);
      point([0, 0]);
    };
    window.addEventListener("resize", resize);
    reduced.addEventListener("change", resize);
    return () => {
      trigger.kill();
      lenis.destroy();
      window.removeEventListener("resize", resize);
      reduced.removeEventListener("change", resize);
    };
  }, [phone, motion]);
  useEffect(() => {
    if (mode) {
      dialog.current.showModal();
      scroll.current.stop();
    } else {
      dialog.current.close();
      if (orbit) scroll.current.stop();
      else scroll.current.start();
    }
  }, [mode, orbit, phone, motion]);
  useEffect(() => {
    document.documentElement.lang = isLao ? "lo" : "en";
  }, [isLao]);
  const lamp = pos > 0;
  useEffect(() => {
    const value = { x: light };
    const tween = gsap.to(value, {
      x: lamp ? 1 : 0,
      duration: 1.5,
      onUpdate: () => illuminate(value.x),
    });
    return () => tween.kill();
  }, [lamp]);
  const [kelvin, setKelvin] = useState(temp);
  useEffect(() => {
    const value = { x: kelvin };
    const tween = gsap.to(value, {
      x: temp,
      duration: 1.5,
      onUpdate: () => setKelvin(value.x),
    });
    return () => tween.kill();
  }, [temp]);
  const heat = (3500 - kelvin) / 2200;
  const fixed = motion || plan || cut || compare || id === 20;
  const zoom = fixed ? 1 : 1.018 + (i === 0 ? 0.12 : 0.04) * f * (1 - blend);
  const pins = id === 14 ? groundPins : roomPins;
  useEffect(() => {
    if (phone || orbit) return;
    if (
      draw.current?.canvas !== canvas.current &&
      canvas.current.getContext("webgl2")
    )
      draw.current = Object.assign(stage(canvas.current), {
        canvas: canvas.current,
      });
    draw.current?.([...scenes.slice(i, i + 3), id], {
      offset: fixed ? [0, 0] : [pointer[0] * 10, -pointer[1] * 10],
      blend,
      grade,
      ev,
      heat,
      zoom,
      lamp: id === 1 ? light : 0,
      reduce: +motion,
      wipe: cut ? 1 - split / 100 : -1,
    });
  });
  const showTime = [3, 4, 8, 13].includes(id);
  const level = [7, 8, 9, 10, 11, 12, 13, 15, 20].includes(id) ? "2F" : "GF";
  const filter =
    "brightness(" +
    Math.pow(2, ev) +
    ") saturate(" +
    Math.min(1, grade / 2) +
    ") contrast(" +
    (0.5 + Math.min(3, grade) / 6 + Math.max(0, grade - 3) * 0.15) +
    ") hue-rotate(" +
    Math.min(0, heat * 14) +
    "deg) sepia(" +
    Math.max(0, heat * 0.65) +
    ")";
  const title = "ເຮືອນທີ່ເປີດປະຕູຕ້ອນຮັບ";
  const x =
    50 +
    (pointer[0] * 50 * Math.min(1, ((innerWidth / innerHeight) * 9) / 16)) /
      zoom;
  const y =
    50 +
    (pointer[1] * 50 * Math.min(1, ((innerHeight / innerWidth) * 16) / 9)) /
      zoom;
  const tag =
    id === 1 && y > 48 && y < 80
      ? Math.abs(x - 50) < 3
        ? t("Teak door · Oiled", "ປະຕູໄມ້ສັກ · ທານ້ຳມັນ")
        : [30, 42, 58, 70].some((n) => Math.abs(x - n) < 1.6)
          ? t("Column · Limewash", "ເສົາ · ທາປູນຂາວ")
          : ""
      : "";
  return (
    <main
      className={orbit ? "exploring" : ""}
      onPointerMove={(e) => {
        if (!orbit && grade >= 2 && e.pointerType === "mouse")
          point([
            (e.clientX * 2) / innerWidth - 1,
            (e.clientY * 2) / innerHeight - 1,
          ]);
      }}
    >
      {phone ? (
        <article>
          {scenes.map((n, j) => (
            <section key={j} id={"s" + j}>
              <img
                loading={j < 3 ? "eager" : "lazy"}
                alt={labels[n]}
                src={url(n)}
                style={{
                  filter,
                  objectFit: [14, 15].includes(n) ? "contain" : "cover",
                }}
              />
              {j === 19 && (
                <img
                  alt={labels[20]}
                  src={url(20)}
                  style={{
                    filter,
                    clipPath: "inset(0 0 " + (100 - split) + "% 0)",
                  }}
                />
              )}
            </section>
          ))}
        </article>
      ) : (
        <div className="stage">
          <img src={url(id)} alt={labels[id]} style={{ filter }} />
          {cut && (
            <img
              src={url(20)}
              alt={labels[20]}
              style={{
                filter,
                clipPath: "inset(0 0 " + (100 - split) + "% 0)",
              }}
            />
          )}
          <canvas ref={canvas} />
        </div>
      )}
      {grade < 3 && (
        <>
          <ModelLayer
            {...{ id, grade, ev, heat }}
            blend={0}
            clipPath={cut ? "inset(" + split + "% 0 0)" : undefined}
          />
          {!cut && i < 24 && !phone && (
            <ModelLayer
              id={scenes[i + 1]}
              {...{ grade, ev, heat }}
              blend={1 - blend}
            />
          )}
          {cut && (
            <ModelLayer
              id={20}
              {...{ grade, ev, heat, blend }}
              clipPath={"inset(0 0 " + (100 - split) + "% 0)"}
            />
          )}
        </>
      )}
      <div className="shade" />
      {compare && (
        <div
          className="before"
          style={{
            opacity: phone || manual !== null ? 1 : clamp(f * 6),
            clipPath: "inset(0 " + (100 - split) + "% 0 0)",
          }}
        >
          <span>{t("Existing photo unavailable", "ບໍ່ມີຮູບກ່ອນປັບປຸງ")}</span>
        </div>
      )}
      {(compare || cut) && (
        <div
          className={"wipe " + (cut ? "horizontal" : "")}
          style={{ "--at": split + "%" }}
        >
          <b>{cut ? "2F" : t("Before", "ກ່ອນ")}</b>
          <b>{cut ? "GF" : t("After", "ຫຼັງ")}</b>
          <input
            aria-label={titles[chapter]}
            type="range"
            step="0.01"
            value={split}
            onKeyDown={(e) => {
              if (e.key.startsWith("Arrow")) {
                e.preventDefault();
                const plus = cut
                  ? ["ArrowRight", "ArrowDown"]
                  : ["ArrowRight", "ArrowUp"];
                drag(
                  Math.min(
                    100,
                    Math.max(0, split + (plus.includes(e.key) ? 5 : -5)),
                  ),
                );
              }
            }}
            onChange={(e) => drag(+e.target.value)}
          />
        </div>
      )}
      {plan && (
        <div className="pins">
          {pins.map(([x, y, j]) => (
            <button
              key={j}
              style={{ left: x + "%", top: y + "%" }}
              aria-label={labels[scenes[j]]}
              onClick={() => {
                back.current = i;
                go(j);
              }}
            >
              <svg viewBox="0 0 44 44">
                <circle cx="22" cy="22" r="20" />
                <text x="22" y="26" textAnchor="middle">
                  {id === 15 ? "R" + (j - 12) : number(j - 7)}
                </text>
              </svg>
              <span>{labels[scenes[j]]}</span>
            </button>
          ))}
        </div>
      )}
      {orbit && (
        <Orbit
          zoom={phone ? 1 : zoom}
          id={cut && split > 50 ? 20 : blend > 0.5 ? scenes[i + 1] : id}
          motion={motion}
          grade={grade}
          ev={ev}
          heat={heat}
          t={t}
          close={leave}
        />
      )}
      {!orbit && (
        <button
          className="enter"
          ref={entry}
          onClick={() => {
            toggle(false);
            enter(true);
          }}
        >
          3D
        </button>
      )}
      <header>
        <button className="brand" onClick={() => go(0)}>
          <Logo />
          <span>
            BAN APHAY<small>LPB HOTEL</small>
          </span>
        </button>
        <button className="lang" onClick={() => language(!isLao)}>
          <span className={isLao ? "dim" : ""}>EN</span> /{" "}
          <span className={isLao ? "" : "dim"}>ລາວ</span>
        </button>
        <button className="outline" onClick={() => open("stay")}>
          {t("Enquire", "ສອບຖາມ")} <span>↗</span>
        </button>
        <button
          className="menu"
          aria-label={t("Chapters", "ເນື້ອໃນ")}
          onClick={() => open("menu")}
        >
          <i />
          <i />
        </button>
      </header>
      <nav aria-label={t("Journey", "ການຢ້ຽມຊົມ")}>
        {chapters.map((j, k) => (
          <button
            key={j}
            aria-label={titles[k]}
            aria-current={chapter === k ? "step" : undefined}
            onClick={() => go(j)}
          >
            <i />
            <span>{titles[k]}</span>
          </button>
        ))}
        {chapter > 1 && chapter < 8 && (
          <button
            className="map"
            onClick={() => go(level === "GF" ? 21 : 22)}
            aria-label={labels[level === "GF" ? 14 : 15]}
          >
            <svg viewBox="0 0 30 48">
              <path d="M1 1H29V47H1ZM1 16H29M16 1V16M11 16V42H29M11 29H29" />
              <circle
                r="3"
                cx={
                  roomPins.concat(groundPins).find((p) => p[2] === i)?.[0] < 48
                    ? 6
                    : 21
                }
                cy={
                  ([...roomPins, ...groundPins].find((p) => p[2] === i)?.[1] ||
                    55) * 0.45
                }
              />
            </svg>
            {level}
          </button>
        )}
      </nav>
      {i === 0 ? (
        <div
          className="hero"
          style={{
            opacity: phone
              ? 1 - clamp((f - 0.5) * 2)
              : 1 - clamp((f - 0.14) * 1.8),
          }}
        >
          <div className="kicker">
            {t(title, "A house that opens its doors")}
          </div>
          <h1>
            {isLao ? (
              title
            ) : (
              <>
                A house that
                <br />
                <em>opens its doors</em>
              </>
            )}
          </h1>
        </div>
      ) : (
        <div className={plan ? "caption compact" : "caption"}>
          <small>
            {number(chapter + 1)}　/　{titles[chapter]}
          </small>
          <h2>{labels[id]}</h2>
          {i === 24 && (
            <button className="outline" onClick={() => open("stay")}>
              {t("Enquire", "ສອບຖາມ")} ↗
            </button>
          )}
          {back.current && !plan && (
            <button
              onClick={() => {
                go(back.current);
                back.current = null;
              }}
            >
              ↩ {t("Return to plan", "ກັບແຜນຜັງ")}
            </button>
          )}
        </div>
      )}
      {tag && !phone && pointer[1] !== 0 && (
        <div
          className="tag"
          style={{
            left: (pointer[0] + 1) * 50 + "%",
            top: (pointer[1] + 1) * 50 + "%",
          }}
        >
          {tag}
        </div>
      )}
      <footer>
        <button className="scroll" onClick={() => go(i === 24 ? 0 : i + 1)}>
          <span>{i === 24 ? "↑" : "↓"}</span>
          {i === 24
            ? t("Back to start", "ກັບຈຸດເລີ່ມ")
            : t("Scroll to explore", "ເລື່ອນເພື່ອສຳຫຼວດ")}
        </button>
        <div className="location">LUANG PRABANG, LAOS</div>
        <div className="controls">
          {showTime && !orbit && (
            <div className="time">
              {[5600, 3500, 2700].map((k, j) => (
                <button
                  key={k}
                  aria-pressed={temp === k}
                  onClick={() => warm(k)}
                >
                  {
                    t(
                      ["Morning", "Golden", "Evening"],
                      ["ເຊົ້າ", "ແສງທອງ", "ຄ່ຳ"],
                    )[j]
                  }
                </button>
              ))}
            </div>
          )}
          {panel && (
            <div className="settings">
              {[
                [t("Exposure", "ແສງ"), ev, -1, 1, 0.05, expose, " EV"],
                [
                  t("White balance", "ອຸນຫະພູມສີ"),
                  temp,
                  2700,
                  5600,
                  50,
                  warm,
                  " K",
                ],
              ].map(([name, value, min, max, step, change, unit]) => (
                <label key={unit}>
                  {name}　{value}
                  {unit}
                  <input
                    type="range"
                    {...{ min, max, step, value }}
                    onChange={(e) => change(+e.target.value)}
                  />
                </label>
              ))}
            </div>
          )}
          <div className="scale">
            <div>
              {t("Realism", "ຄວາມສົມຈິງ")}
              <span>
                {Math.round(grade)} · {gradeName}
              </span>
            </div>
            <div className="track">
              {levels.map((n) => (
                <i key={n} />
              ))}
              <input
                aria-label={t("Realism", "ຄວາມສົມຈິງ")}
                aria-valuetext={gradeName}
                type="range"
                min="0"
                max="4"
                step=".01"
                value={grade}
                onChange={(e) => adjust(+e.target.value)}
                onKeyDown={(e) => {
                  if (e.key.startsWith("Arrow")) {
                    e.preventDefault();
                    adjust(
                      Math.max(
                        0,
                        Math.min(
                          4,
                          Math.round(grade) +
                            (["ArrowRight", "ArrowUp"].includes(e.key)
                              ? 1
                              : -1),
                        ),
                      ),
                    );
                  }
                }}
              />
            </div>
          </div>
          <button
            className="tune"
            aria-expanded={panel}
            aria-label={t("Lighting settings", "ປັບແສງ")}
            onClick={() => toggle(!panel)}
          >
            <svg
              width="24"
              viewBox="0 0 24 24"
              stroke="currentColor"
              fill="none"
            >
              <path d="M1 6h5m4 0h13M1 17h13m4 0h5" />
              <circle cx="8" cy="6" r="2" />
              <circle cx="16" cy="17" r="2" />
            </svg>
          </button>
        </div>
      </footer>
      <dialog ref={dialog} data-lenis-prevent="" onCancel={() => open("")}>
        <button
          className="close"
          aria-label={t("Close", "ປິດ")}
          onClick={() => open("")}
        >
          ×
        </button>
        {mode === "menu" ? (
          <>
            <small>BAN APHAY LPB HOTEL</small>
            <p>
              {t(
                "A two-storey Lao house in Luang Prabang, renovated for four guest rooms and a shared lounge.",
                "ເຮືອນລາວສອງຊັ້ນໃນຫຼວງພະບາງ ປັບປຸງເປັນຫ້ອງພັກ 4 ຫ້ອງ ແລະ ຫ້ອງຮັບແຂກ.",
              )}
            </p>
            {titles.map((name, k) => (
              <button
                className="chapter"
                key={name}
                onClick={() => go(chapters[k])}
              >
                <small>{number(k + 1)}</small>
                {name}
              </button>
            ))}
          </>
        ) : (
          mode === "stay" && (
            <Enquiry t={t} room={id >= 8 && id <= 11 ? "R" + (id - 7) : "R1"} />
          )
        )}
      </dialog>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
