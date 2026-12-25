import {useEffect,useState} from "react";
import {Link,useLocation} from "react-router-dom";
import {ArrowUpRight, Menu, X, Phone} from "lucide-react";
import {SITE_NAME,PHONE_HREF,PHONE_NUMBER,CATEGORIES} from "@/lib/constants";
const links=[["Services","/access"],["Locations","/locations"],["Partners","/partners"],["Contact","/contact"]];
export default function Header(){
 const {pathname}=useLocation();
 const [open,toggle]=useState(false);
 const [solid,set]=useState(false);
 useEffect(()=>{
 const update=()=>set(window.scrollY>32);
 update();window.addEventListener("scroll",update,{passive:true});
 return ()=>window.removeEventListener("scroll",update);
 },[]);
 useEffect(()=>{toggle(false)},[pathname]);
 // On a category page the header button goes to that page's own quote form.
 const onCategory=CATEGORIES.some(c=>pathname.replace(/\/$/,"")===c.href);
 return <header className={"mast "+(pathname==="/"&&!solid&&!open?"clear":"")} onKeyDown={e=>{if(e.key==="Escape")toggle(false)}}>
 <Link to="/" className="signature" onClick={()=>toggle(false)}>
 <svg viewBox="0 0 50 48" width="46" height="46" aria-hidden="true" fill="currentColor"><path d="M3 5h18v1l-6 1v28h12q5 0 8-9h1l-2 11H3v-1l7-1V7L3 6z"/><path d="M46 12v11h-1q-2-10-11-10c-14 0-14 29 0 29q8 0 11-9h1l-1 8q-5 3-12 3c-21 0-21-33 1-33q6 0 10 3z"/></svg>
 <span>{SITE_NAME}</span></Link>
 <nav className={open?"expanded":""}>{links.map(([name,url])=><Link key={url} aria-current={pathname.startsWith(url)?"page":undefined} to={url+"/"} onClick={()=>toggle(false)}>{name}</Link>)}
 <a className="nav-phone" href={PHONE_HREF}>{PHONE_NUMBER}</a></nav>
 <div className="mast-tools"><a href={PHONE_HREF} aria-label={"Call "+PHONE_NUMBER}><Phone size={18}/></a>
 {onCategory
 ?<a href="#quote-form" data-cta="header-quote" onClick={()=>toggle(false)}>Get a Quote <ArrowUpRight size={16}/></a>
 :<Link to="/quote/" data-cta="header-quote" onClick={()=>toggle(false)}>Get a Quote <ArrowUpRight size={16}/></Link>}
 <button aria-expanded={open} aria-label="Toggle navigation" onClick={()=>toggle(!open)}>{open?<X/>:<Menu/>}</button></div></header>
}