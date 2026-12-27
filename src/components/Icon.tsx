/* The design's Material Symbols, bundled as SVG so they work offline. */
import add from '@material-symbols/svg-400/outlined/add.svg?raw';
import addPhoto from '@material-symbols/svg-400/outlined/add_a_photo.svg?raw';
import back from '@material-symbols/svg-400/outlined/arrow_back.svg?raw';
import check from '@material-symbols/svg-400/outlined/check.svg?raw';
import boxDone from '@material-symbols/svg-400/outlined/check_box-fill.svg?raw';
import box from '@material-symbols/svg-400/outlined/check_box_outline_blank.svg?raw';
import circleDone from '@material-symbols/svg-400/outlined/check_circle-fill.svg?raw';
import calendar from '@material-symbols/svg-400/outlined/calendar_month.svg?raw';
import prev from '@material-symbols/svg-400/outlined/chevron_left.svg?raw';
import next from '@material-symbols/svg-400/outlined/chevron_right.svg?raw';
import close from '@material-symbols/svg-400/outlined/close.svg?raw';
import note from '@material-symbols/svg-400/outlined/edit_note.svg?raw';
import noteFill from '@material-symbols/svg-400/outlined/edit_note-fill.svg?raw';
import heart from '@material-symbols/svg-400/outlined/favorite.svg?raw';
import heartFill from '@material-symbols/svg-400/outlined/favorite-fill.svg?raw';
import help from '@material-symbols/svg-400/outlined/help.svg?raw';
import gym from '@material-symbols/svg-400/outlined/fitness_center.svg?raw';
import gymFill from '@material-symbols/svg-400/outlined/fitness_center-fill.svg?raw';
import home from '@material-symbols/svg-400/outlined/home.svg?raw';
import homeFill from '@material-symbols/svg-400/outlined/home-fill.svg?raw';
import fire from '@material-symbols/svg-400/outlined/local_fire_department.svg?raw';
import lock from '@material-symbols/svg-400/outlined/lock.svg?raw';
import book from '@material-symbols/svg-400/outlined/menu_book.svg?raw';
import bookFill from '@material-symbols/svg-400/outlined/menu_book-fill.svg?raw';
import chart from '@material-symbols/svg-400/outlined/monitoring.svg?raw';
import chartFill from '@material-symbols/svg-400/outlined/monitoring-fill.svg?raw';
import person from '@material-symbols/svg-400/outlined/person.svg?raw';
import personFill from '@material-symbols/svg-400/outlined/person-fill.svg?raw';
import camera from '@material-symbols/svg-400/outlined/photo_camera.svg?raw';
import circle from '@material-symbols/svg-400/outlined/radio_button_unchecked.svg?raw';
import clock from '@material-symbols/svg-400/outlined/schedule.svg?raw';
import clockFill from '@material-symbols/svg-400/outlined/schedule-fill.svg?raw';
import trophy from '@material-symbols/svg-400/outlined/trophy.svg?raw';
import trophyFill from '@material-symbols/svg-400/outlined/trophy-fill.svg?raw';
import tune from '@material-symbols/svg-400/outlined/tune.svg?raw';
import tuneFill from '@material-symbols/svg-400/outlined/tune-fill.svg?raw';
import verified from '@material-symbols/svg-400/outlined/verified.svg?raw';

const ICONS = {
  add, addPhoto, back, check, boxDone, box, circleDone, calendar, prev, next, close, note, noteFill, heart, heartFill, help, gym, gymFill,
  home, homeFill, fire, lock, book, bookFill, chart, chartFill, person, personFill, camera, circle,
  clock, clockFill, trophy, trophyFill, tune, tuneFill, verified,
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 18, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 [&>svg]:size-full [&>svg]:fill-current ${className}`}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}
