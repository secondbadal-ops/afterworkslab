import {RATES,HEADER} from './engine.mjs';
export function demo(){
  const template={start:'2027-01',end:'2027-03',tax:'포함',jeju:'3000',island:'5000',back:'300',fixed:'12000',switch:'0'};
  return {split:true,checked:true,cards:[
    {...template,basis:'전월',prev:'110',min:'300',rates:RATES+'\n80,2,2600,1950\n100,5,3400,2890\n140,15,3950,3290'},
    {...template,basis:'당월',prev:'0',min:'100',fixed:'8000',back:'100',rates:RATES+'\n80,2,2450,2300\n100,5,2700,2520\n140,20,3050,2800'}
  ],loads:HEADER+'\n2027-01,소형,300,80,1.7,일반,발송,자유\n2027-01,중형,95,95,4,일반,발송,자유\n2027-01,중형제주,5,98,4,제주,발송,자유\n2027-01,반품,10,80,2,일반,회수,자유\n2027-02,소형,480,75,2,일반,발송,자유\n2027-02,대형,130,116,10,일반,발송,자유\n2027-02,반품,20,79,1.8,도서,회수,자유\n2027-03,소형,410,76,1.9,일반,발송,자유\n2027-03,대형,110,121,12,일반,발송,자유'}
}
export function blank(){
  return {checked:false,split:false,cards:[0,1].map(()=>({start:'',end:'',tax:'',basis:'전월',min:'',prev:'',fixed:'',switch:'',jeju:'',island:'',back:'',rates:RATES+'\n'})),loads:HEADER+'\n'}
}
