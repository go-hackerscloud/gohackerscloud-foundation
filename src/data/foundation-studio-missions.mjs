const mission=(id,title,difficulty,minutes,files,steps,hint,question,options,correct,explanation)=>({id,title,difficulty,minutes,files,steps,hint,question,options,correct,explanation});
export const missions=[
mission('dependency','Dependency security','Beginner',10,
[['package.json','{"name":"sample-app","dependencies":{"example-library":"1.0.0"}}'],['scan-report.txt','SIMULATED: example-library 1.0.0; illustrative fix 1.0.1'],['release-policy.txt','Release blocked until publisher review and rescan']],
[['Inspect sample scan','SIMULATED: outdated example-library 1.0.0'],['Review simulated fix','SIMULATED: illustrative fix 1.0.1; verify compatibility'],['Simulate rescan','SIMULATED: sample finding resolved; no release approval']],
'Confirm affected ranges before choosing a fix.','What evidence supports a fix?',['Successful build alone','Publisher ranges and fresh scan','Application starts'],1,'A compatible publisher-confirmed fix and fresh evidence are needed.'),
mission('container','Container image scanning','Beginner',12,
[['Dockerfile','FROM example-base:1.0\nUSER 10001'],['image-scan.txt','FICTIONAL finding in example-base 1.0'],['image-policy.txt','Require verified base digest and fresh scan']],
[['Inspect image report','SIMULATED: outdated base package identified'],['Review base replacement','SIMULATED: compatible patched base proposed; digest verification required'],['Compare new report','SIMULATED: example finding absent; independent review required']],
'An image tag is not immutable evidence.','What identifies an exact image?',['Image digest','Image nickname','Build duration'],0,'A digest identifies immutable content; provenance still requires review.'),
mission('pipeline','CI/CD pipeline security','Intermediate',15,
[['pipeline.yml','example-job:\n  permissions: write-all\n  checks: build-only'],['policy.txt','Require least privilege and security checks'],['review.txt','FICTIONAL: excessive permissions and missing gate']],
[['Inspect pipeline','SIMULATED: broad permissions detected'],['Review restricted policy','SIMULATED: narrow permissions and mandatory scan proposed'],['Simulate gate','SIMULATED: sample gate passes; no actual deployment']],
'Check permission scope and fail-closed gates.','Which policy is preferable?',['Write access everywhere','Skip failed checks','Minimum required permissions and mandatory checks'],2,'Least privilege and required checks reduce exposure.'),
mission('secrets','Secrets detection and remediation','Intermediate',15,
[['example.env','DEMO_TOKEN=FAKE_NOT_A_REAL_SECRET'],['secret-report.txt','FICTIONAL: placeholder credential exposure'],['response.txt','Revoke or rotate actual exposed credentials; investigate access']],
[['Inspect sample alert','SIMULATED: placeholder exposure flagged'],['Review response','SIMULATED: rotation, removal and investigation proposed'],['Verify fictional closure','SIMULATED: replacement placeholder and review recorded']],
'Removing a secret from a file does not revoke it.','What matters for a genuinely exposed credential?',['Only delete the line','Revoke or rotate and investigate','Rename the file'],1,'Revocation or rotation and investigation address the exposure.'),
mission('sbom','Software bill of materials','Intermediate',15,
[['sbom.json','{"components":[{"name":"example-library","version":"1.0.0"}]}'],['inventory.txt','FICTIONAL: expected two components; one missing'],['policy.txt','Require complete inventory and provenance']],
[['Inspect inventory','SIMULATED: one component missing'],['Review corrected SBOM','SIMULATED: second fictional component added'],['Compare inventory','SIMULATED: sample inventory matches; not vulnerability clearance']],
'An SBOM describes components, not security approval.','What does a complete SBOM establish?',['Inventory of components','Zero vulnerabilities','Automatic release approval'],0,'An inventory supports analysis but does not establish security clearance.')
];
export function initialProgress(){return Object.fromEntries(missions.map(m=>[m.id,{stage:0,answer:null}]));}
export function advance(state,index){
 if(!Number.isInteger(index)||index!==state.stage||index<0||index>=3)return state;
 return {...state,stage:state.stage+1};
}
export function assessAnswer(state,index){
 if(state.stage!==3||state.answer!==null||!Number.isInteger(index)||index<0||index>2)return state;
 return {...state,answer:index};
}
export function score(m,state){return state.stage===3&&state.answer===m.correct?1:0;}
