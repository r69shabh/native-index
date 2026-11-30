import { useState } from 'react';
import type { Region } from './catalog-policy';
import { ArrowLeft, ArrowRight, BatteryFull, BookOpen, Camera, Check, ChevronLeft, CirclePlus, CloudSun, Headphones, Heart, Image, MapPin, Menu, MoreHorizontal, Pause, Plus, Search, Signal, SkipBack, SkipForward, Sun, Wifi } from 'lucide-react';
import type { Capture as CaptureData } from './catalog';
import './capture.css';

export function captureSource(screen: CaptureData) {
  if (screen.media.kind !== 'image') return undefined;
  if (import.meta.env.VITE_USE_PUBLISHER_REFERENCES !== '1' || screen.media.src.startsWith('/contributed/')) return screen.media.src;
  const original = screen.publisherImage;
  return original?.startsWith('https://') ? original : undefined;
}

function SamplePhoto() {
  const [failed, setFailed] = useState(false);
  return failed ? null : <img src={`${import.meta.env.BASE_URL}coast.webp`} alt="" onError={() => setFailed(true)} />;
}

function StatusBar() {
  return <div className="phone-status"><span>9:41</span><i /><div><Signal /><Wifi /><BatteryFull /></div></div>;
}

function Journal() {
  return <>
    <div className="phone-top"><Menu /><span className="phone-app-name">Fieldnotes</span><div className="phone-avatar">L</div></div>
    <div className="phone-heading"><p>Your journal</p><h3>Out in<br />the field.</h3></div>
    <div className="journal-photo">
      <SamplePhoto />
      <div className="journal-photo-label"><MapPin /><span>Pacific coast</span></div>
      <div className="journal-photo-title">Mornings on the coast</div>
    </div>
    <div className="journal-overline">Recent entries</div>
    <div className="journal-list">
      <div><CloudSun /><span><b>Salt air and fog</b><small>Nov 19</small></span><MoreHorizontal /></div>
      <div><MapPin /><span><b>Overlook trail</b><small>Nov 12</small></span><MoreHorizontal /></div>
    </div>
    <div className="journal-toolbar"><div><BookOpen /><Search /><MapPin /></div><span><Plus /></span></div>
  </>;
}

function Editor() {
  return <>
    <div className="phone-top"><ArrowLeft /><span className="phone-save">Save <Check /></span></div>
    <div className="phone-heading"><p>Journal</p><h3>New<br />entry</h3></div>
    <div className="editor-fields">
      <div><small>Title</small><b>Mornings on the coast</b></div>
      <div><small>Observation</small><p>The fog lifted just as we reached the bluff. The water was quiet below.</p></div>
    </div>
    <div className="editor-photo"><SamplePhoto /><span><Image /> Pacific coast</span></div>
    <div className="editor-actions"><span><Camera /></span><span><Image /></span><span><MapPin /></span><span><MoreHorizontal /></span></div>
  </>;
}

function Confirmation() {
  return <>
    <div className="phone-top"><ChevronLeft /><span className="phone-app-name">Fieldnotes</span><MoreHorizontal /></div>
    <div className="phone-confirmation">
      <div className="confirmation-mark"><Check /></div>
      <h3>Entry saved</h3>
      <p>Filed in your journal.</p>
    </div>
    <div className="confirmation-photo"><SamplePhoto /><div><span>Pacific coast</span><b>Mornings on the coast</b></div></div>
    <div className="confirmation-actions"><span>Back to journal <ArrowRight /></span><i><CirclePlus /></i></div>
  </>;
}

function Weather() {
  return <>
    <div className="phone-top"><Menu /><span className="phone-app-name">Weatherline</span><MapPin /></div>
    <div className="sample-weather-city">San Francisco</div>
    <div className="sample-weather-main"><CloudSun /><strong>18°</strong><b>Partly cloudy</b><small>High 19° &nbsp; Low 13°</small></div>
    <div className="sample-weather-hours"><b>Hourly forecast</b><div>{['Now', '12 PM', '1 PM', '2 PM'].map((hour, index) => <span key={hour}>{hour}<Sun />{18 + (index % 2)}°</span>)}</div></div>
    <div className="sample-weather-hours sample-weather-week"><b>7-day forecast</b><span>Tomorrow <CloudSun /> 16° / 20°</span></div>
  </>;
}

function Player() {
  return <>
    <div className="phone-top"><ChevronLeft /><span className="phone-app-name">Now playing</span><MoreHorizontal /></div>
    <div className="sample-album"><div className="sample-record" /><b>LOW<br />TIDE</b><span>Juniper Sound</span></div>
    <div className="sample-track"><div><h3>After the rain</h3><p>Juniper Sound</p></div><Heart /></div>
    <div className="sample-track-progress"><i /><span>1:24</span><span>3:48</span></div>
    <div className="sample-player-controls"><SkipBack /><span><Pause /></span><SkipForward /></div>
    <div className="sample-player-bottom"><Headphones /> Listening on this device</div>
  </>;
}

function Habits() {
  return <>
    <div className="phone-top"><Menu /><span className="phone-app-name">Small Steps</span><div className="phone-avatar">S</div></div>
    <div className="phone-heading"><p>Tuesday, Nov 24</p><h3>Today</h3></div>
    <div className="sample-habit-week">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => <span key={index} data-checked={index < 2}>{day}<i>{index < 2 && <Check />}</i></span>)}</div>
    <div className="sample-habit-progress"><strong>2 of 4</strong><span>habits complete</span><i /></div>
    <div className="sample-habit-list"><b>Daily habits</b>{['Drink water', 'Read 10 pages', 'Go for a walk', 'Write one line'].map((label, index) => <div key={label}><span data-checked={index < 2}>{index < 2 && <Check />}</span>{label}</div>)}</div>
    <div className="sample-habit-add"><Plus /></div>
  </>;
}

function CaptureImage({ screen, region }: { screen: CaptureData & { media: Extract<CaptureData['media'], { kind: 'image' }> }; region?: Region }) {
  const [failed, setFailed] = useState(false);
  const { width, height } = screen.media;
  const src = captureSource(screen);
  const alt = [screen.title, screen.description].filter(Boolean).join('. ');
  if (failed || !src) return <span className="capture-unavailable">Image unavailable</span>;
  const image = <img className={`capture-image ${screen.frame === 'rounded-device' ? 'capture-image--device' : ''}`}
    src={src} width={width} height={height} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
  if (!region) return image;
  return <span className="capture-focus">
    {image}
    <span className="capture-focus-region" aria-hidden="true" style={{
      left: `${region.x * 100}%`, top: `${region.y * 100}%`,
      width: `${region.width * 100}%`, height: `${region.height * 100}%`,
    }} />
  </span>;
}

export function Capture({ screen, region }: { screen: CaptureData; region?: Region }) {
  if (screen.media.kind === 'image') {
    return <CaptureImage key={screen.media.src} screen={{ ...screen, media: screen.media }} region={region} />;
  }

  const { layout } = screen.media;

  return <div className={`phone phone--${layout}`} role="img" aria-label={`${screen.title}. ${screen.description}`}>
    <div className="phone-content" aria-hidden="true">
      <StatusBar />
      {layout === 'journal' && <Journal />}
      {layout === 'editor' && <Editor />}
      {layout === 'confirmation' && <Confirmation />}
      {layout === 'weather' && <Weather />}
      {layout === 'player' && <Player />}
      {layout === 'habits' && <Habits />}
      <div className="phone-gesture" />
    </div>
  </div>;
}
