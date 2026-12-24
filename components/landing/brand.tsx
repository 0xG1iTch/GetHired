const e = "M0 44C0 25 13 14 29 14C47 14 57 27 56 47H14C16 60 32 65 42 54L52 62C36 82 0 73 0 44ZM14 37H42C39 22 17 22 14 37Z";

export function Brand() {
  return (
    <span className="wordmark">
      <span className="sr-only">GetHired</span>
      <svg width="34" height="34" viewBox="0 0 44 44" fill="currentColor" aria-hidden="true">
        <path d="M2 14 26 1v10L11 18.8V35L2 40Z M14 19 35 8.5V19L22 26Z M24 28 42 18.5V34L24 44Z"/>
        <path fill="var(--hot, #f15534)" d="M14 19 24 25 22 26V40L14 35Z"/>
      </svg>
      <svg className="brand-name" viewBox="0 -9 420 83" fill="currentColor" fillRule="evenodd" aria-hidden="true">
        <path d="M73 8 61 19C46 -2 16 8 16 33C16 62 53 69 59 42H38V28H75V35C75 85 0 87 0 33C0 -10 51 -23 73 8Z"/>
        <path transform="translate(78)" d={e}/>
        <path d="M141 -2H155V15H169V28H155V50Q155 62 169 58V72Q141 78 141 51V28H134V15H141Z"/>
        <path d="M174 -7H189V23H222V-7H237V71H222V38H189V71H174Z"/>
        <circle cx="252" cy="0" r="8.5"/>
        <path d="M245 15H259V71H245Z M269 15H283V24Q289 12 303 15V30Q283 26 283 47V71H269Z"/>
        <path transform="translate(304)" d={e}/>
        <path d="M406 -7H420V71H406V64C392 82 361 72 361 43C361 15 391 5 406 22ZM375 43C375 65 406 65 406 43C406 21 375 21 375 43Z"/>
      </svg>
    </span>
  );
}
