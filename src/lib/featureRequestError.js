/** A service/version error must never be presented as a payment requirement. */
export function featureRequestError(error){
 const requiresPlan=error?.status===402||error?.data?.code==='premium_required';
 const message=error?.status===404?'This feature is being updated. Please try again later.':error?.message||'This feature could not load. Please try again.';
 return {message,requiresPlan};
}
