import { Fragment } from 'react';
/** Limited emphasis from editor text, rendered as escaped React text. */
export default function InlineText({children}){
 return String(children||'').split(/(\*\*[^*]+\*\*)/g).map((part,i)=>part.startsWith('**')&&part.endsWith('**')?<strong key={i}>{part.slice(2,-2)}</strong>:<Fragment key={i}>{part}</Fragment>);
}
