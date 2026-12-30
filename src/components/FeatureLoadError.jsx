import { featureRequestError } from '../lib/featureRequestError';
export default function FeatureLoadError({error,onRetry}){
 return <section role="alert" className="upgrade-panel"><h1 className="text-2xl">This feature could not load.</h1><p className="upgrade-muted mt-3">{featureRequestError(error).message}</p>{onRetry&&<button onClick={onRetry} className="aurora-button mt-5">Try again</button>}</section>;
}
