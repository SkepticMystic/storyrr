import {
  Alert02Icon as Alert02Data,
  AlertCircleIcon as AlertCircleData,
  ArrowDown01Icon as ArrowDown01Data,
  ArrowDown02Icon as ArrowDown02Data,
  ArrowDownWideNarrowIcon as ArrowDownWideNarrowData,
  ArrowLeft01Icon as ArrowLeft01Data,
  ArrowRight01Icon as ArrowRight01Data,
  ArrowRight02Icon as ArrowRight02Data,
  ArrowUp02Icon as ArrowUp02Data,
  AudioBook01Icon as AudioBook01Data,
  BookOpen01Icon as BookOpen01Data,
  Cancel01Icon as Cancel01Data,
  CancelCircleIcon as CancelCircleData,
  CheckmarkCircle02Icon as CheckmarkCircle02Data,
  CircleArrowRight02Icon as CircleArrowRight02Data,
  CircleArrowUp02Icon as CircleArrowUp02Data,
  Clock01Icon as Clock01Data,
  Copy01Icon as Copy01Data,
  Delete02Icon as Delete02Data,
  DiscoverCircleIcon as DiscoverCircleData,
  Download01Icon as Download01Data,
  Edit02Icon as Edit02Data,
  File02Icon as File02Data,
  FileXIcon as FileXData,
  FilterIcon as FilterData,
  FlaskConicalIcon as FlaskConicalData,
  GripVerticalIcon as GripVerticalData,
  HardDriveIcon as HardDriveData,
  HeadphonesIcon as HeadphonesData,
  InboxIcon as InboxData,
  InformationCircleIcon as InformationCircleData,
  LibrariesIcon as LibrariesData,
  Link04Icon as Link04Data,
  LinkSquare02Icon as LinkSquare02Data,
  LoaderCircleIcon as LoaderCircleData,
  Loading03Icon as Loading03Data,
  Logout01Icon as Logout01Data,
  Menu01Icon as Menu01Data,
  MinusSignIcon as MinusSignData,
  PanelLeftIcon as PanelLeftData,
  PauseIcon as PauseData,
  PlayIcon as PlayData,
  PlusSignIcon as PlusSignData,
  PreferenceHorizontalIcon as PreferenceHorizontalData,
  ReloadIcon as ReloadData,
  RotateCcwIcon as RotateCcwData,
  Search01Icon as Search01Data,
  Settings01Icon as Settings01Data,
  SquareLock02Icon as SquareLock02Data,
  StarIcon as StarData,
  Tag01Icon as Tag01Data,
  Tick02Icon as Tick02Data,
  TranslateIcon as TranslateData,
  UnavailableIcon as UnavailableData,
  Unlink04Icon as Unlink04Data,
  UserAdd01Icon as UserAdd01Data,
  UserIcon as UserData,
  UserMultiple02Icon as UserMultiple02Data,
  ViewIcon as ViewData,
  ViewOffSlashIcon as ViewOffSlashData,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type HugeiconsIconProps, type IconSvgElement } from "@hugeicons/react";

/**
 * The app's icons: Hugeicons (free set: rounded strokes), each under the name the code
 * uses for it. One place to pick the drawing behind a name, and to set the stroke: the
 * set is drawn at 1.5, shadcn renders it at 2, which matches the weight of the text.
 *
 * Names are the app's, not Hugeicons': theirs are numbered variants ("Tick02", "Delete02"),
 * and some mislead ("Compass" is a drawing compass). Add an icon here, then import it
 * from this module; components added by the shadcn CLI use `<HugeiconsIcon>` directly.
 */
export type IconProps = Omit<HugeiconsIconProps, "icon"> & React.RefAttributes<SVGSVGElement>;
export type Icon = (props: IconProps) => React.ReactElement;

function icon(data: IconSvgElement): Icon {
  return function Icon(props) {
    return <HugeiconsIcon icon={data} strokeWidth={2} {...props} />;
  };
}

export const ArrowDownIcon = /* @__PURE__ */ icon(ArrowDown02Data);
export const ArrowDownWideNarrowIcon = /* @__PURE__ */ icon(ArrowDownWideNarrowData);
export const ArrowRightCircleIcon = /* @__PURE__ */ icon(CircleArrowRight02Data);
export const ArrowRightIcon = /* @__PURE__ */ icon(ArrowRight02Data);
export const ArrowUpIcon = /* @__PURE__ */ icon(ArrowUp02Data);
export const BanIcon = /* @__PURE__ */ icon(UnavailableData);
export const BookAudioIcon = /* @__PURE__ */ icon(AudioBook01Data);
export const BookOpenIcon = /* @__PURE__ */ icon(BookOpen01Data);
export const CheckCircleIcon = /* @__PURE__ */ icon(CheckmarkCircle02Data);
export const CheckIcon = /* @__PURE__ */ icon(Tick02Data);
export const ChevronDownIcon = /* @__PURE__ */ icon(ArrowDown01Data);
export const ChevronLeftIcon = /* @__PURE__ */ icon(ArrowLeft01Data);
export const ChevronRightIcon = /* @__PURE__ */ icon(ArrowRight01Data);
export const CircleAlertIcon = /* @__PURE__ */ icon(AlertCircleData);
export const CircleArrowUpIcon = /* @__PURE__ */ icon(CircleArrowUp02Data);
export const CircleCheckIcon = /* @__PURE__ */ icon(CheckmarkCircle02Data);
export const ClockIcon = /* @__PURE__ */ icon(Clock01Data);
export const CompassIcon = /* @__PURE__ */ icon(DiscoverCircleData);
export const CopyIcon = /* @__PURE__ */ icon(Copy01Data);
export const DownloadIcon = /* @__PURE__ */ icon(Download01Data);
export const ExternalLinkIcon = /* @__PURE__ */ icon(LinkSquare02Data);
export const EyeIcon = /* @__PURE__ */ icon(ViewData);
export const EyeOffIcon = /* @__PURE__ */ icon(ViewOffSlashData);
export const FileTextIcon = /* @__PURE__ */ icon(File02Data);
export const FileXIcon = /* @__PURE__ */ icon(FileXData);
export const FilterIcon = /* @__PURE__ */ icon(FilterData);
export const FlaskConicalIcon = /* @__PURE__ */ icon(FlaskConicalData);
export const GripVerticalIcon = /* @__PURE__ */ icon(GripVerticalData);
export const HardDriveIcon = /* @__PURE__ */ icon(HardDriveData);
export const HeadphonesIcon = /* @__PURE__ */ icon(HeadphonesData);
export const InboxIcon = /* @__PURE__ */ icon(InboxData);
export const InfoIcon = /* @__PURE__ */ icon(InformationCircleData);
export const LanguagesIcon = /* @__PURE__ */ icon(TranslateData);
export const LibraryIcon = /* @__PURE__ */ icon(LibrariesData);
export const LinkIcon = /* @__PURE__ */ icon(Link04Data);
export const Loader2Icon = /* @__PURE__ */ icon(LoaderCircleData);
export const LoaderIcon = /* @__PURE__ */ icon(Loading03Data);
export const LockIcon = /* @__PURE__ */ icon(SquareLock02Data);
export const LogOutIcon = /* @__PURE__ */ icon(Logout01Data);
export const MenuIcon = /* @__PURE__ */ icon(Menu01Data);
export const MinusIcon = /* @__PURE__ */ icon(MinusSignData);
export const OctagonXIcon = /* @__PURE__ */ icon(CancelCircleData);
export const PanelLeftIcon = /* @__PURE__ */ icon(PanelLeftData);
export const PauseIcon = /* @__PURE__ */ icon(PauseData);
export const PencilIcon = /* @__PURE__ */ icon(Edit02Data);
export const PlayIcon = /* @__PURE__ */ icon(PlayData);
export const PlusIcon = /* @__PURE__ */ icon(PlusSignData);
export const RefreshCwIcon = /* @__PURE__ */ icon(ReloadData);
export const RotateCcwIcon = /* @__PURE__ */ icon(RotateCcwData);
export const SearchIcon = /* @__PURE__ */ icon(Search01Data);
export const Settings2Icon = /* @__PURE__ */ icon(PreferenceHorizontalData);
export const SettingsIcon = /* @__PURE__ */ icon(Settings01Data);
export const StarIcon = /* @__PURE__ */ icon(StarData);
export const TagIcon = /* @__PURE__ */ icon(Tag01Data);
export const Trash2Icon = /* @__PURE__ */ icon(Delete02Data);
export const TriangleAlertIcon = /* @__PURE__ */ icon(Alert02Data);
export const UnlinkIcon = /* @__PURE__ */ icon(Unlink04Data);
export const UserIcon = /* @__PURE__ */ icon(UserData);
export const UserPlusIcon = /* @__PURE__ */ icon(UserAdd01Data);
export const UsersIcon = /* @__PURE__ */ icon(UserMultiple02Data);
export const XIcon = /* @__PURE__ */ icon(Cancel01Data);
