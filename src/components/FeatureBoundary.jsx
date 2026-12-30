import { Link, useLocation } from 'react-router-dom';
import { useFeatures } from '../lib/features';
import { adminControlIsActive, featureForUserPath } from '../lib/featureAvailability';
export default function FeatureBoundary({admin=false,children}){
 const {pathname}=useLocation();const {isOn,isUserFeatureOn}=useFeatures();
 const active=admin?adminControlIsActive(pathname.replace(/^\/staff(?=\/|$)/,'/admin'),isUserFeatureOn):isOn(featureForUserPath(pathname));
 if(active)return children;
 return <section className="upgrade-panel"><h1 className="text-2xl">This feature is currently unavailable.</h1><p className="upgrade-muted mt-3">{admin?'Its user feature is switched off, so its management tools are hidden. Feature availability can be changed in Settings.':'Your other tools are still available.'}</p><Link className="aurora-button mt-5" to={admin?'/admin':'/home'}>Back to dashboard</Link></section>;
}
