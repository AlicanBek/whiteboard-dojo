// Stroke icons drawn to match Excalidraw's own menu icons (20px, 1.25 stroke).
function Icon({ children }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.25"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export function DiceIcon() {
  return (
    <Icon>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <circle cx="8.5" cy="8.5" r="0.9" fill="currentColor" />
      <circle cx="15.5" cy="8.5" r="0.9" fill="currentColor" />
      <circle cx="12" cy="12" r="0.9" fill="currentColor" />
      <circle cx="8.5" cy="15.5" r="0.9" fill="currentColor" />
      <circle cx="15.5" cy="15.5" r="0.9" fill="currentColor" />
    </Icon>
  );
}

export function PencilIcon() {
  return (
    <Icon>
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" />
      <path d="M13.5 6.5l4 4" />
    </Icon>
  );
}

export function PenIcon() {
  return (
    <Icon>
      <path d="M12 20l7-7-6.5-6.5L4.5 9 4 20l1-.1L15 18" />
      <path d="M4.5 19.5l6-6" />
      <circle cx="11.5" cy="12.5" r="1.4" />
      <path d="M12.5 6.5l2.5-2.5 6.5 6.5-2.5 2.5" />
    </Icon>
  );
}

export function HighlighterIcon() {
  return (
    <Icon>
      <path d="M9 14.5l-1.5-1.5a1 1 0 0 1 0-1.4L15 4l5 5-7.6 7.5a1 1 0 0 1-1.4 0L9 14.5z" />
      <path d="M8 13.5L5.5 16l2.5 2.5 2.5-2.5" />
      <path d="M4 21h16" strokeWidth="2.5" />
    </Icon>
  );
}

export function UploadIcon() {
  return (
    <Icon>
      <path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" />
      <path d="M7 9l5-5 5 5" />
      <path d="M12 4v12" />
    </Icon>
  );
}

export function PdfIcon() {
  return (
    <Icon>
      <path d="M13 4H7a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9z" />
      <path d="M13 4v5h5" />
      <path d="M9 16.5c1.2-2.2 2-2.2 2.6-.8s1.3 1.3 2.9-.7" />
    </Icon>
  );
}

export function PeopleIcon() {
  return (
    <Icon>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <path d="M15.5 5.2a3 3 0 0 1 0 5.6" />
      <path d="M17.5 14.3a5.5 5.5 0 0 1 3 4.7" />
    </Icon>
  );
}

export function DownloadIcon() {
  return (
    <Icon>
      <path d="M12 4v11" />
      <path d="M7.5 10.5 12 15l4.5-4.5" />
      <path d="M5 19h14" />
    </Icon>
  );
}

export function ImageIcon() {
  return (
    <Icon>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m20 16-4.5-4.5L7 19" />
    </Icon>
  );
}

export function RenameIcon() {
  return (
    <Icon>
      <path d="M14.5 5.5 18.5 9.5" />
      <path d="M5 19l1-4L16 5a2 2 0 0 1 3 3L9 18l-4 1z" />
    </Icon>
  );
}

export function TemplateIcon() {
  return (
    <Icon>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </Icon>
  );
}

export function SearchIcon() {
  return (
    <Icon>
      <circle cx="11" cy="11" r="6" />
      <path d="m15.5 15.5 4 4" />
    </Icon>
  );
}

export function PlusIcon() {
  return (
    <Icon>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Icon>
  );
}

export function MoreIcon() {
  return (
    <Icon>
      <circle cx="6" cy="12" r="1.1" fill="currentColor" />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" />
      <circle cx="18" cy="12" r="1.1" fill="currentColor" />
    </Icon>
  );
}

export function CopyIcon() {
  return (
    <Icon>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </Icon>
  );
}

export function PinIcon() {
  return (
    <Icon>
      <path d="M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6z" />
      <path d="M12 15v5" />
    </Icon>
  );
}

export function TrashIcon() {
  return (
    <Icon>
      <path d="M5 7h14" />
      <path d="M9.5 7V4.5h5V7" />
      <path d="m7 7 .8 12.5h8.4L17 7" />
    </Icon>
  );
}

export function OpenIcon() {
  return (
    <Icon>
      <path d="M13 5h6v6" />
      <path d="m19 5-8 8" />
      <path d="M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4" />
    </Icon>
  );
}

export function FolderIcon() {
  return (
    <Icon>
      <path d="M4 7a1 1 0 0 1 1-1h4l2 2h8a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
    </Icon>
  );
}
