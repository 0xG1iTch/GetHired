import {Briefcase} from "./briefcase";
// Campus geometry adapted from the supplied 1337.svg.
function Building(){
  return <g strokeLinejoin="round">
      <polygon pathLength="1" points="71.2,255.6 395.1,442.6 395.1,434.9 71.2,247.9" fill="currentColor" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="555.1,350.2 395.1,442.6 395.1,434.9 555.1,342.5" fill="currentColor" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="231.2,155.5 555.1,342.5 395.1,434.9 71.2,247.9" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="164.6,251.2 381.7,376.6 349.4,395.3 132.2,269.9" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <line pathLength="1" x1="263.6" y1="308.4" x2="231.2" y2="327.1" stroke="currentColor" strokeWidth="1.13" strokeLinecap="round"/>
      <line pathLength="1" x1="282.7" y1="319.4" x2="250.3" y2="338.1" stroke="currentColor" strokeWidth="1.13" strokeLinecap="round"/>
      <polygon pathLength="1" points="228.4,193.4 234.1,196.8 234.1,174.8 228.4,171.4" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="239.8,193.4 234.1,196.8 234.1,174.8 239.8,171.4" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="234.1,168.2 239.8,171.4 234.1,174.8 228.4,171.4" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="259.8,211.6 265.5,214.9 265.5,192.9 259.8,189.6" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="271.2,211.6 265.5,214.9 265.5,192.9 271.2,189.6" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="265.5,186.3 271.2,189.6 265.5,192.9 259.8,189.6" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="291.2,229.8 297.0,233.1 297.0,211.1 291.2,207.8" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="302.7,229.8 297.0,233.1 297.0,211.1 302.7,207.8" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="297.0,204.4 302.7,207.8 297.0,211.1 291.2,207.8" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="322.7,247.9 328.4,251.2 328.4,229.2 322.7,225.9" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="334.1,247.9 328.4,251.2 328.4,229.2 334.1,225.9" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="328.4,222.6 334.1,225.9 328.4,229.2 322.7,225.9" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="354.1,266.1 359.8,269.4 359.8,247.4 354.1,244.1" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="365.5,266.1 359.8,269.4 359.8,247.4 365.5,244.1" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="359.8,240.8 365.5,244.1 359.8,247.4 354.1,244.1" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="385.6,284.2 391.3,287.5 391.3,265.5 385.6,262.2" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="397.0,284.2 391.3,287.5 391.3,265.5 397.0,262.2" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="391.3,258.9 397.0,262.2 391.3,265.5 385.6,262.2" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="417.0,302.4 422.7,305.7 422.7,283.7 417.0,280.4" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="428.4,302.4 422.7,305.7 422.7,283.7 428.4,280.4" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="422.7,277.1 428.4,280.4 422.7,283.7 417.0,280.4" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="448.4,320.5 454.1,323.8 454.1,301.8 448.4,298.5" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="459.9,320.5 454.1,323.8 454.1,301.8 459.9,298.5" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="454.1,295.2 459.9,298.5 454.1,301.8 448.4,298.5" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="479.9,338.7 485.6,342.0 485.6,320.0 479.9,316.7" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="491.3,338.7 485.6,342.0 485.6,320.0 491.3,316.7" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="485.6,313.4 491.3,316.7 485.6,320.0 479.9,316.7" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="156.9,198.4 438.9,361.2 438.9,290.8 156.9,128.0" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="511.3,319.4 438.9,361.2 438.9,290.8 511.3,249.0" fill="currentColor" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="229.3,86.2 511.3,249.0 438.9,290.8 156.9,128.0" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="229.3,78.5 524.6,249.0 524.6,240.2 229.3,69.7" fill="var(--paper)" stroke="currentColor" strokeWidth="1.01" strokeLinejoin="round" />
      <polygon pathLength="1" points="229.3,78.5 143.6,128.0 143.6,119.2 229.3,69.7" fill="var(--paper)" stroke="currentColor" strokeWidth="1.01" strokeLinejoin="round" />
      <line pathLength="1" x1="335.1" y1="211.0" x2="378.9" y2="185.7" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <line pathLength="1" x1="365.8" y1="188.3" x2="378.9" y2="185.7" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <line pathLength="1" x1="395.1" y1="195.1" x2="412.2" y2="205.0" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <line pathLength="1" x1="412.2" y1="205.0" x2="368.4" y2="230.3" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <line pathLength="1" x1="351.3" y1="220.4" x2="368.4" y2="230.3" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <line pathLength="1" x1="378.3" y1="210.7" x2="390.3" y2="217.7" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <line pathLength="1" x1="419.8" y1="209.4" x2="437.0" y2="219.3" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <line pathLength="1" x1="437.0" y1="219.3" x2="393.2" y2="244.6" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <line pathLength="1" x1="376.0" y1="234.7" x2="393.2" y2="244.6" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <line pathLength="1" x1="403.1" y1="225.0" x2="415.1" y2="232.0" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <line pathLength="1" x1="444.6" y1="223.7" x2="461.8" y2="233.6" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <line pathLength="1" x1="461.8" y1="233.6" x2="406.8" y2="252.5" stroke="var(--hot)" strokeWidth="4.25" strokeLinecap="round"/>
      <polygon pathLength="1" points="143.6,199.5 438.9,370.0 438.9,289.7 143.6,119.2" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="524.6,320.5 438.9,370.0 438.9,289.7 524.6,240.2" fill="#d4d3cd" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <line pathLength="1" x1="143.6" y1="192.9" x2="438.9" y2="363.4" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="313.9" x2="438.9" y2="363.4" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="187.0" x2="438.9" y2="357.5" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="308.0" x2="438.9" y2="357.5" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="181.0" x2="438.9" y2="351.5" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="302.0" x2="438.9" y2="351.5" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="175.1" x2="438.9" y2="345.6" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="296.1" x2="438.9" y2="345.6" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="169.1" x2="438.9" y2="339.6" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="290.1" x2="438.9" y2="339.6" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="163.2" x2="438.9" y2="333.7" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="284.2" x2="438.9" y2="333.7" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="157.3" x2="438.9" y2="327.8" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="278.3" x2="438.9" y2="327.8" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="151.3" x2="438.9" y2="321.8" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="272.3" x2="438.9" y2="321.8" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="145.4" x2="438.9" y2="315.9" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="266.4" x2="438.9" y2="315.9" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="139.4" x2="438.9" y2="309.9" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="260.4" x2="438.9" y2="309.9" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="133.5" x2="438.9" y2="304.0" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="254.5" x2="438.9" y2="304.0" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="127.6" x2="438.9" y2="298.1" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="248.6" x2="438.9" y2="298.1" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="121.6" x2="438.9" y2="292.1" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="242.6" x2="438.9" y2="292.1" stroke="currentColor" strokeWidth="0.82" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="199.5" x2="143.6" y2="119.2" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="168.2" y1="213.7" x2="168.2" y2="133.4" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="192.8" y1="227.9" x2="192.8" y2="147.6" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="217.4" y1="242.1" x2="217.4" y2="161.8" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="242.0" y1="256.3" x2="242.0" y2="176.0" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="266.6" y1="270.5" x2="266.6" y2="190.2" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="291.2" y1="284.8" x2="291.2" y2="204.4" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="315.9" y1="299.0" x2="315.9" y2="218.7" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="340.5" y1="313.2" x2="340.5" y2="232.9" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="365.1" y1="327.4" x2="365.1" y2="247.1" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="389.7" y1="341.6" x2="389.7" y2="261.3" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="414.3" y1="355.8" x2="414.3" y2="275.5" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="438.9" y1="370.0" x2="438.9" y2="289.7" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="320.5" x2="524.6" y2="240.2" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="496.1" y1="337.0" x2="496.1" y2="256.7" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="467.5" y1="353.5" x2="467.5" y2="273.2" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="438.9" y1="370.0" x2="438.9" y2="289.7" stroke="currentColor" strokeWidth="1.64" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="173.1" x2="438.9" y2="343.6" stroke="currentColor" strokeWidth="2.02" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="294.1" x2="438.9" y2="343.6" stroke="currentColor" strokeWidth="2.02" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="146.7" x2="438.9" y2="317.2" stroke="currentColor" strokeWidth="2.02" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="267.7" x2="438.9" y2="317.2" stroke="currentColor" strokeWidth="2.02" strokeLinecap="round"/>
      <line pathLength="1" x1="143.6" y1="119.2" x2="438.9" y2="289.7" stroke="currentColor" strokeWidth="1.89" strokeLinecap="round"/>
      <line pathLength="1" x1="524.6" y1="240.2" x2="438.9" y2="289.7" stroke="currentColor" strokeWidth="1.89" strokeLinecap="round"/>
      <polygon pathLength="1" points="162.1,231.1 168.9,235.0 168.9,214.1 162.1,210.2" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="174.6,231.7 168.9,235.0 168.9,214.1 174.6,210.8" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="167.8,206.9 174.6,210.8 168.9,214.1 162.1,210.2" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="193.5,249.2 200.4,253.2 200.4,232.3 193.5,228.3" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="206.1,249.9 200.4,253.2 200.4,232.3 206.1,229.0" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="199.2,225.0 206.1,229.0 200.4,232.3 193.5,228.3" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="224.9,267.4 231.8,271.3 231.8,250.4 224.9,246.5" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="237.5,268.0 231.8,271.3 231.8,250.4 237.5,247.1" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="230.7,243.2 237.5,247.1 231.8,250.4 224.9,246.5" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="256.4,285.5 263.2,289.5 263.2,268.6 256.4,264.6" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="269.0,286.2 263.2,289.5 263.2,268.6 269.0,265.3" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="262.1,261.3 269.0,265.3 263.2,268.6 256.4,264.6" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="287.8,303.7 294.7,307.6 294.7,286.7 287.8,282.8" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="300.4,304.3 294.7,307.6 294.7,286.7 300.4,283.4" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="293.5,279.5 300.4,283.4 294.7,286.7 287.8,282.8" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="319.3,321.8 326.1,325.8 326.1,304.9 319.3,300.9" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="331.8,322.5 326.1,325.8 326.1,304.9 331.8,301.6" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="325.0,297.6 331.8,301.6 326.1,304.9 319.3,300.9" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="350.7,340.0 357.5,343.9 357.5,323.0 350.7,319.1" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="363.3,340.6 357.5,343.9 357.5,323.0 363.3,319.7" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="356.4,315.8 363.3,319.7 357.5,323.0 350.7,319.1" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="382.1,358.1 389.0,362.1 389.0,341.2 382.1,337.2" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="394.7,358.8 389.0,362.1 389.0,341.2 394.7,337.9" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="387.8,333.9 394.7,337.9 389.0,341.2 382.1,337.2" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="413.6,376.3 420.4,380.2 420.4,359.3 413.6,355.4" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="426.1,376.9 420.4,380.2 420.4,359.3 426.1,356.0" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="419.3,352.1 426.1,356.0 420.4,359.3 413.6,355.4" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="171.2,204.4 185.6,235.8 185.6,176.4 171.2,145.0" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="185.6,235.8 213.1,228.6 213.1,169.2 185.6,176.4" fill="currentColor" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="171.2,145.0 185.6,176.4 213.1,169.2" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="175.5,207.3 181.6,220.5 181.6,200.0 175.5,186.8" fill="var(--paper)" stroke="currentColor" strokeWidth="1.13" strokeLinejoin="round" fillOpacity="0"/>
      <polygon pathLength="1" points="175.5,181.5 181.6,194.7 181.6,174.3 175.5,161.1" fill="var(--paper)" stroke="currentColor" strokeWidth="1.13" strokeLinejoin="round" fillOpacity="0"/>
      <polygon pathLength="1" points="350.3,312.3 361.5,341.8 361.5,283.5 350.3,253.9" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="361.5,341.8 388.4,334.3 388.4,275.9 361.5,283.5" fill="currentColor" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="350.3,253.9 361.5,283.5 388.4,275.9" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="353.7,314.5 358.4,327.0 358.4,307.0 353.7,294.6" fill="var(--paper)" stroke="currentColor" strokeWidth="1.13" strokeLinejoin="round" fillOpacity="0"/>
      <polygon pathLength="1" points="353.7,289.3 358.4,301.8 358.4,281.9 353.7,269.4" fill="var(--paper)" stroke="currentColor" strokeWidth="1.13" strokeLinejoin="round" fillOpacity="0"/>
      <polygon pathLength="1" points="250.3,289.7 267.4,299.6 267.4,132.4 250.3,122.5" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="285.5,289.1 267.4,299.6 267.4,132.4 285.5,121.9" fill="currentColor" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <polygon pathLength="1" points="268.4,112.1 285.5,121.9 267.4,132.4 250.3,122.5" fill="var(--paper)" stroke="currentColor" strokeWidth="1.39" strokeLinejoin="round" />
      <circle pathLength="1" cx="254.1" cy="134.6" r="1.9" fill="currentColor"/>
      <circle pathLength="1" cx="263.6" cy="140.1" r="1.9" fill="currentColor"/>
      <circle pathLength="1" cx="254.1" cy="143.0" r="1.9" fill="currentColor"/>
      <circle pathLength="1" cx="263.6" cy="148.5" r="1.9" fill="currentColor"/>
      <circle pathLength="1" cx="254.1" cy="151.3" r="1.9" fill="currentColor"/>
      <circle pathLength="1" cx="263.6" cy="156.8" r="1.9" fill="currentColor"/>
      <circle pathLength="1" cx="254.1" cy="159.7" r="1.9" fill="currentColor"/>
      <circle pathLength="1" cx="263.6" cy="165.2" r="1.9" fill="currentColor"/>
      <path pathLength="1" d="M111.2 251.2 Q115.2 225.9 111.2 200.6 M111.2 200.6 Q102.2 192.4 94.8 202.5 M111.2 200.6 Q107.3 186.9 104.0 194.8 M111.2 200.6 Q115.2 186.9 118.4 194.8 M111.2 200.6 Q120.0 191.7 127.2 201.5 M111.2 200.6 Q119.7 198.2 126.6 210.6 M111.2 200.6 Q103.1 198.9 96.5 211.6" stroke="var(--paper)" strokeWidth="5.36" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path pathLength="1" d="M111.2 251.2 Q115.2 225.9 111.2 200.6 M111.2 200.6 Q102.2 192.4 94.8 202.5 M111.2 200.6 Q107.3 186.9 104.0 194.8 M111.2 200.6 Q115.2 186.9 118.4 194.8 M111.2 200.6 Q120.0 191.7 127.2 201.5 M111.2 200.6 Q119.7 198.2 126.6 210.6 M111.2 200.6 Q103.1 198.9 96.5 211.6" stroke="currentColor" strokeWidth="2.65" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path pathLength="1" d="M395.1 390.9 Q399.1 368.9 395.1 346.9 M395.1 346.9 Q386.0 338.7 378.7 348.8 M395.1 346.9 Q391.1 333.2 387.9 341.1 M395.1 346.9 Q399.0 333.2 402.3 341.1 M395.1 346.9 Q403.9 338.0 411.1 347.8 M395.1 346.9 Q403.6 344.5 410.5 356.9 M395.1 346.9 Q387.0 345.1 380.4 357.8" stroke="var(--paper)" strokeWidth="5.36" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path pathLength="1" d="M395.1 390.9 Q399.1 368.9 395.1 346.9 M395.1 346.9 Q386.0 338.7 378.7 348.8 M395.1 346.9 Q391.1 333.2 387.9 341.1 M395.1 346.9 Q399.0 333.2 402.3 341.1 M395.1 346.9 Q403.9 338.0 411.1 347.8 M395.1 346.9 Q403.6 344.5 410.5 356.9 M395.1 346.9 Q387.0 345.1 380.4 357.8" stroke="currentColor" strokeWidth="2.65" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path pathLength="1" d="M389.4 416.2 Q393.4 387.6 389.4 359.0 M389.4 359.0 Q380.3 350.8 372.9 360.9 M389.4 359.0 Q385.4 345.3 382.2 353.2 M389.4 359.0 Q393.3 345.3 396.5 353.2 M389.4 359.0 Q398.2 350.1 405.3 359.9 M389.4 359.0 Q397.8 356.6 404.8 369.0 M389.4 359.0 Q381.3 357.3 374.6 369.9" stroke="var(--paper)" strokeWidth="5.36" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path pathLength="1" d="M389.4 416.2 Q393.4 387.6 389.4 359.0 M389.4 359.0 Q380.3 350.8 372.9 360.9 M389.4 359.0 Q385.4 345.3 382.2 353.2 M389.4 359.0 Q393.3 345.3 396.5 353.2 M389.4 359.0 Q398.2 350.1 405.3 359.9 M389.4 359.0 Q397.8 356.6 404.8 369.0 M389.4 359.0 Q381.3 357.3 374.6 369.9" stroke="currentColor" strokeWidth="2.65" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
  </g>;
}

export function Campus({showBriefcase = true}: {showBriefcase?: boolean} = {}){
  return <svg className="campus" viewBox="0 0 620 510" aria-hidden="true" fill="none">
    <g stroke="currentColor" strokeWidth=".65" opacity=".35">
      <g transform="matrix(1 .577 -1 .577 232 133)" opacity=".55">
        {Array.from({length:20},(_,i)=><path key={i} d={`M${i*19} 0v209`}/>)}
        {Array.from({length:12},(_,i)=><path key={i} d={`M0 ${i*19}h361`}/>)}
      </g>
      <path strokeDasharray="4 5" d="M71 175V310M229 20V240M525 160V371M395 319V480M25 185L548 487M36 226L369 34M230 18L585 223M303 489L599 318"/>
      <path d="M152 83l77 -44 316 182m-324 -187 16 10m-16 0 16 -10M39 340h12m-6 -6v12M528 97h12m-6 -6v12M149 421h12m-6 -6v12"/>
    </g>
    <g className="model"><Building/></g>
    <g className="guides" fontFamily="monospace" fontSize="12" fill="currentColor">
      <g stroke="var(--hot)" strokeWidth="1.4" fill="none">
        <path d="M268 123L173 28H52M488 280l60 -60h62M199 287l-65 65H8"/>
        {[[268,123],[488,280],[199,287]].map(([x,y])=><g key={x}><circle cx={x} cy={y} r="7" fill="var(--paper)"/><circle cx={x} cy={y} r="3" fill="var(--hot)"/></g>)}
      </g>
      <text x="52" y="20">01 / PROJECTS</text><text x="610" y="210" textAnchor="end">02 / SKILLS</text><text x="8" y="343">03 / JOB MATCHES</text>
    </g>
    {showBriefcase && <svg x="110" y="334" width="149" height="147" viewBox="0 0 142 140"><g className="case-arrival"><Briefcase/></g></svg>}
  </svg>;
}
