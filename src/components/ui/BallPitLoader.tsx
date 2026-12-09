'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Matter from 'matter-js';
import { UiverseButton } from './UiverseButton';
import { useAudio } from '@/context/AudioContext';
import { useProgress } from '@/lib/deskPreloader';

/**
 * Stack icons drawn centered on each pre-rendered ball sprite (Simple Icons SVG paths).
 * You can freely edit, reorder, or add SVG paths here.
 */
export const BALL_LOADER_ICONS: Array<{ name: string; path: string }> = [
  {
    name: 'React',
    path: 'M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09v.006c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.295zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.05c.455.468.91.992 1.36 1.564-.44-.02-.89-.034-1.345-.034-.46 0-.915.01-1.36.034.44-.572.895-1.096 1.345-1.565zM12 8.1c.74 0 1.477.034 2.202.093.406.582.802 1.203 1.183 1.86.372.64.71 1.29 1.018 1.946-.308.655-.646 1.31-1.013 1.95-.38.66-.773 1.288-1.18 1.87-.728.063-1.466.098-2.21.098-.74 0-1.477-.035-2.202-.093-.406-.582-.802-1.204-1.183-1.86-.372-.64-.71-1.29-1.018-1.946.303-.657.646-1.313 1.013-1.954.38-.66.773-1.286 1.18-1.868.728-.064 1.466-.098 2.21-.098zm-3.635.254c-.24.377-.48.763-.704 1.16-.225.39-.435.782-.635 1.174-.265-.656-.49-1.31-.676-1.947.64-.15 1.315-.283 2.015-.386zm7.26 0c.695.103 1.365.23 2.006.387-.18.632-.405 1.282-.66 1.933-.2-.39-.41-.783-.64-1.174-.225-.392-.465-.774-.705-1.146zm3.063.675c.484.15.944.317 1.375.498 1.732.74 2.852 1.708 2.852 2.476-.005.768-1.125 1.74-2.857 2.475-.42.18-.88.342-1.355.493-.28-.958-.646-1.956-1.1-2.98.45-1.017.81-2.01 1.085-2.964zm-13.395.004c.278.96.645 1.957 1.1 2.98-.45 1.017-.812 2.01-1.086 2.964-.484-.15-.944-.318-1.37-.5-1.732-.737-2.852-1.706-2.852-2.474 0-.768 1.12-1.742 2.852-2.476.42-.18.88-.342 1.356-.494zm11.678 4.28c.265.657.49 1.312.676 1.948-.64.157-1.316.29-2.016.39.24-.375.48-.762.705-1.158.225-.39.435-.788.636-1.18zm-9.945.02c.2.392.41.783.64 1.175.23.39.465.772.705 1.143-.695-.102-1.365-.23-2.006-.386.18-.63.406-1.282.66-1.933zM17.92 16.32c.112.493.2.968.254 1.423.23 1.868-.054 3.32-.714 3.708-.147.09-.338.128-.563.128-1.012 0-2.514-.807-4.11-2.28.686-.72 1.37-1.536 2.02-2.44 1.107-.118 2.154-.3 3.113-.54zm-11.83.01c.96.234 2.006.415 3.107.532.66.905 1.345 1.727 2.035 2.446-1.595 1.483-3.092 2.295-4.11 2.295-.22-.005-.406-.05-.553-.132-.666-.38-.955-1.834-.73-3.703.054-.46.142-.944.25-1.438zm4.56.64c.44.02.89.034 1.345.034.46 0 .915-.01 1.36-.034-.44.572-.895 1.095-1.345 1.565-.455-.47-.91-.993-1.36-1.565z',
  },
  {
    name: 'Next.js',
    path: 'M18.665 21.978C16.758 23.255 14.465 24 12 24 5.377 24 0 18.623 0 12S5.377 0 12 0s12 5.377 12 12c0 3.583-1.574 6.801-4.067 9.001L9.219 7.2H7.2v9.596h1.615V9.251l9.85 12.727Zm-3.332-8.533 1.6 2.061V7.2h-1.6v6.245Z',
  },
  {
    name: 'TypeScript',
    path: 'M1.125 0C.502 0 0 .502 0 1.125v21.75C0 23.498.502 24 1.125 24h21.75c.623 0 1.125-.502 1.125-1.125V1.125C24 .502 23.498 0 22.875 0zm17.363 9.75c.612 0 1.154.037 1.627.111a6.38 6.38 0 0 1 1.306.34v2.458a3.95 3.95 0 0 0-.643-.361 5.093 5.093 0 0 0-.717-.26 5.453 5.453 0 0 0-1.426-.2c-.3 0-.573.028-.819.086a2.1 2.1 0 0 0-.623.242c-.17.104-.3.229-.393.374a.888.888 0 0 0-.14.49c0 .196.053.373.156.529.104.156.252.304.443.444s.423.276.696.41c.273.135.582.274.926.416.47.197.892.407 1.266.628.374.222.695.473.963.753.268.279.472.598.614.957.142.359.214.776.214 1.253 0 .657-.125 1.21-.373 1.656a3.033 3.033 0 0 1-1.012 1.085 4.38 4.38 0 0 1-1.487.596c-.566.12-1.163.18-1.79.18a9.916 9.916 0 0 1-1.84-.164 5.544 5.544 0 0 1-1.512-.493v-2.63a5.033 5.033 0 0 0 3.237 1.2c.333 0 .624-.03.872-.09.249-.06.456-.144.623-.25.166-.108.29-.234.373-.38a1.023 1.023 0 0 0-.074-1.089 2.12 2.12 0 0 0-.537-.5 5.597 5.597 0 0 0-.807-.444 27.72 27.72 0 0 0-1.007-.436c-.918-.383-1.602-.852-2.053-1.405-.45-.553-.676-1.222-.676-2.005 0-.614.123-1.141.369-1.582.246-.441.58-.804 1.004-1.089a4.494 4.494 0 0 1 1.47-.629 7.536 7.536 0 0 1 1.77-.201zm-15.113.188h9.563v2.166H9.506v9.646H6.789v-9.646H3.375z',
  },
  {
    name: 'JavaScript',
    path: 'M0 0h24v24H0V0zm22.034 18.276c-.175-1.095-.888-2.015-3.003-2.873-.736-.345-1.554-.585-1.797-1.14-.091-.33-.105-.51-.046-.705.15-.646.915-.84 1.515-.66.39.12.75.42.976.9 1.034-.676 1.034-.676 1.755-1.125-.27-.42-.404-.601-.586-.78-.63-.705-1.469-1.065-2.834-1.034l-.705.089c-.676.165-1.32.525-1.71 1.005-1.14 1.291-.811 3.541.569 4.471 1.365 1.02 3.361 1.244 3.616 2.205.24 1.17-.87 1.545-1.966 1.41-.811-.18-1.26-.586-1.755-1.336l-1.83 1.051c.21.48.45.689.81 1.109 1.74 1.756 6.09 1.666 6.871-1.004.029-.09.24-.705.074-1.65l.046.067zm-8.983-7.245h-2.248c0 1.938-.009 3.864-.009 5.805 0 1.232.063 2.363-.138 2.711-.33.689-1.18.601-1.566.48-.396-.196-.597-.466-.83-.855-.063-.105-.11-.196-.127-.196l-1.825 1.125c.305.63.75 1.172 1.324 1.517.855.51 2.004.675 3.207.405.783-.226 1.458-.691 1.811-1.411.51-.93.402-2.07.397-3.346.012-2.054 0-4.109 0-6.179l.004-.056z',
  },
  {
    name: 'Node.js',
    path: 'M11.998,24c-0.321,0-0.641-0.084-0.922-0.247l-2.936-1.737c-0.438-0.245-0.224-0.332-0.08-0.383 c0.585-0.203,0.703-0.25,1.328-0.604c0.065-0.037,0.151-0.023,0.218,0.017l2.256,1.339c0.082,0.045,0.197,0.045,0.272,0l8.795-5.076 c0.082-0.047,0.134-0.141,0.134-0.238V6.921c0-0.099-0.053-0.192-0.137-0.242l-8.791-5.072c-0.081-0.047-0.189-0.047-0.271,0 L3.075,6.68C2.99,6.729,2.936,6.825,2.936,6.921v10.15c0,0.097,0.054,0.189,0.139,0.235l2.409,1.392 c1.307,0.654,2.108-0.116,2.108-0.89V7.787c0-0.142,0.114-0.253,0.256-0.253h1.115c0.139,0,0.255,0.112,0.255,0.253v10.021 c0,1.745-0.95,2.745-2.604,2.745c-0.508,0-0.909,0-2.026-0.551L2.28,18.675c-0.57-0.329-0.922-0.945-0.922-1.604V6.921 c0-0.659,0.353-1.275,0.922-1.603l8.795-5.082c0.557-0.315,1.296-0.315,1.848,0l8.794,5.082c0.57,0.329,0.924,0.944,0.924,1.603 v10.15c0,0.659-0.354,1.273-0.924,1.604l-8.794,5.078C12.643,23.916,12.324,24,11.998,24z M19.099,13.993 c0-1.9-1.284-2.406-3.987-2.763c-2.731-0.361-3.009-0.548-3.009-1.187c0-0.528,0.235-1.233,2.258-1.233 c1.807,0,2.473,0.389,2.747,1.607c0.024,0.115,0.129,0.199,0.247,0.199h1.141c0.071,0,0.138-0.031,0.186-0.081 c0.048-0.054,0.074-0.123,0.067-0.196c-0.177-2.098-1.571-3.076-4.388-3.076c-2.508,0-4.004,1.058-4.004,2.833 c0,1.925,1.488,2.457,3.895,2.695c2.88,0.282,3.103,0.703,3.103,1.269c0,0.983-0.789,1.402-2.642,1.402 c-2.327,0-2.839-0.584-3.011-1.742c-0.02-0.124-0.126-0.215-0.253-0.215h-1.137c-0.141,0-0.254,0.112-0.254,0.253 c0,1.482,0.806,3.248,4.655,3.248C17.501,17.007,19.099,15.91,19.099,13.993z',
  },
  {
    name: 'Tailwind CSS',
    path: 'M12.001,4.8c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 C13.666,10.618,15.027,12,18.001,12c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C16.337,6.182,14.976,4.8,12.001,4.8z M6.001,12c-3.2,0-5.2,1.6-6,4.8c1.2-1.6,2.6-2.2,4.2-1.8c0.913,0.228,1.565,0.89,2.288,1.624 c1.177,1.194,2.538,2.576,5.512,2.576c3.2,0,5.2-1.6,6-4.8c-1.2,1.6-2.6,2.2-4.2,1.8c-0.913-0.228-1.565-0.89-2.288-1.624 C10.337,13.382,8.976,12,6.001,12z',
  },
  {
    name: 'PostgreSQL',
    path: 'M23.5594 14.7228a.5269.5269 0 0 0-.0563-.1191c-.139-.2632-.4768-.3418-1.0074-.2321-1.6533.3411-2.2935.1312-2.5256-.0191 1.342-2.0482 2.445-4.522 3.0411-6.8297.2714-1.0507.7982-3.5237.1222-4.7316a1.5641 1.5641 0 0 0-.1509-.235C21.6931.9086 19.8007.0248 17.5099.0005c-1.4947-.0158-2.7705.3461-3.1161.4794a9.449 9.449 0 0 0-.5159-.0816 8.044 8.044 0 0 0-1.3114-.1278c-1.1822-.0184-2.2038.2642-3.0498.8406-.8573-.3211-4.7888-1.645-7.2219.0788C.9359 2.1526.3086 3.8733.4302 6.3043c.0409.818.5069 3.334 1.2423 5.7436.4598 1.5065.9387 2.7019 1.4334 3.582.553.9942 1.1259 1.5933 1.7143 1.7895.4474.1491 1.1327.1441 1.8581-.7279.8012-.9635 1.5903-1.8258 1.9446-2.2069.4351.2355.9064.3625 1.39.3772a.0569.0569 0 0 0 .0004.0041 11.0312 11.0312 0 0 0-.2472.3054c-.3389.4302-.4094.5197-1.5002.7443-.3102.064-1.1344.2339-1.1464.8115-.0025.1224.0329.2309.0919.3268.2269.4231.9216.6097 1.015.6331 1.3345.3335 2.5044.092 3.3714-.6787-.017 2.231.0775 4.4174.3454 5.0874.2212.5529.7618 1.9045 2.4692 1.9043.2505 0 .5263-.0291.8296-.0941 1.7819-.3821 2.5557-1.1696 2.855-2.9059.1503-.8707.4016-2.8753.5388-4.1012.0169-.0703.0357-.1207.057-.1362.0007-.0005.0697-.0471.4272.0307a.3673.3673 0 0 0 .0443.0068l.2539.0223.0149.001c.8468.0384 1.9114-.1426 2.5312-.4308.6438-.2988 1.8057-1.0323 1.5951-1.6698zM2.371 11.8765c-.7435-2.4358-1.1779-4.8851-1.2123-5.5719-.1086-2.1714.4171-3.6829 1.5623-4.4927 1.8367-1.2986 4.8398-.5408 6.108-.13-.0032.0032-.0066.0061-.0098.0094-2.0238 2.044-1.9758 5.536-1.9708 5.7495-.0002.0823.0066.1989.0162.3593.0348.5873.0996 1.6804-.0735 2.9184-.1609 1.1504.1937 2.2764.9728 3.0892.0806.0841.1648.1631.2518.2374-.3468.3714-1.1004 1.1926-1.9025 2.1576-.5677.6825-.9597.5517-1.0886.5087-.3919-.1307-.813-.5871-1.2381-1.3223-.4796-.839-.9635-2.0317-1.4155-3.5126zm6.0072 5.0871c-.1711-.0428-.3271-.1132-.4322-.1772.0889-.0394.2374-.0902.4833-.1409 1.2833-.2641 1.4815-.4506 1.9143-1.0002.0992-.126.2116-.2687.3673-.4426a.3549.3549 0 0 0 .0737-.1298c.1708-.1513.2724-.1099.4369-.0417.156.0646.3078.26.3695.4752.0291.1016.0619.2945-.0452.4444-.9043 1.2658-2.2216 1.2494-3.1676 1.0128zm2.094-3.988-.0525.141c-.133.3566-.2567.6881-.3334 1.003-.6674-.0021-1.3168-.2872-1.8105-.8024-.6279-.6551-.9131-1.5664-.7825-2.5004.1828-1.3079.1153-2.4468.079-3.0586-.005-.0857-.0095-.1607-.0122-.2199.2957-.2621 1.6659-.9962 2.6429-.7724.4459.1022.7176.4057.8305.928.5846 2.7038.0774 3.8307-.3302 4.7363-.084.1866-.1633.3629-.2311.5454zm7.3637 4.5725c-.0169.1768-.0358.376-.0618.5959l-.146.4383a.3547.3547 0 0 0-.0182.1077c-.0059.4747-.054.6489-.115.8693-.0634.2292-.1353.4891-.1794 1.0575-.11 1.4143-.8782 2.2267-2.4172 2.5565-1.5155.3251-1.7843-.4968-2.0212-1.2217a6.5824 6.5824 0 0 0-.0769-.2266c-.2154-.5858-.1911-1.4119-.1574-2.5551.0165-.5612-.0249-1.9013-.3302-2.6462.0044-.2932.0106-.5909.019-.8918a.3529.3529 0 0 0-.0153-.1126 1.4927 1.4927 0 0 0-.0439-.208c-.1226-.4283-.4213-.7866-.7797-.9351-.1424-.059-.4038-.1672-.7178-.0869.067-.276.1831-.5875.309-.9249l.0529-.142c.0595-.16.134-.3257.213-.5012.4265-.9476 1.0106-2.2453.3766-5.1772-.2374-1.0981-1.0304-1.6343-2.2324-1.5098-.7207.0746-1.3799.3654-1.7088.5321a5.6716 5.6716 0 0 0-.1958.1041c.0918-1.1064.4386-3.1741 1.7357-4.4823a4.0306 4.0306 0 0 1 .3033-.276.3532.3532 0 0 0 .1447-.0644c.7524-.5706 1.6945-.8506 2.802-.8325.4091.0067.8017.0339 1.1742.081 1.939.3544 3.2439 1.4468 4.0359 2.3827.8143.9623 1.2552 1.9315 1.4312 2.4543-1.3232-.1346-2.2234.1268-2.6797.779-.9926 1.4189.543 4.1729 1.2811 5.4964.1353.2426.2522.4522.2889.5413.2403.5825.5515.9713.7787 1.2552.0696.087.1372.1714.1885.245-.4008.1155-1.1208.3825-1.0552 1.717-.0123.1563-.0423.4469-.0834.8148-.0461.2077-.0702.4603-.0994.7662zm.8905-1.6211c-.0405-.8316.2691-.9185.5967-1.0105a2.8566 2.8566 0 0 0 .135-.0406 1.202 1.202 0 0 0 .1342.103c.5703.3765 1.5823.4213 3.0068.1344-.2016.1769-.5189.3994-.9533.6011-.4098.1903-1.0957.333-1.7473.3636-.7197.0336-1.0859-.0807-1.1721-.151zm.5695-9.2712c-.0059.3508-.0542.6692-.1054 1.0017-.055.3576-.112.7274-.1264 1.1762-.0142.4368.0404.8909.0932 1.3301.1066.887.216 1.8003-.2075 2.7014a3.5272 3.5272 0 0 1-.1876-.3856c-.0527-.1276-.1669-.3326-.3251-.6162-.6156-1.1041-2.0574-3.6896-1.3193-4.7446.3795-.5427 1.3408-.5661 2.1781-.463zm.2284 7.0137a12.3762 12.3762 0 0 0-.0853-.1074l-.0355-.0444c.7262-1.1995.5842-2.3862.4578-3.4385-.0519-.4318-.1009-.8396-.0885-1.2226.0129-.4061.0666-.7543.1185-1.0911.0639-.415.1288-.8443.1109-1.3505.0134-.0531.0188-.1158.0118-.1902-.0457-.4855-.5999-1.938-1.7294-3.253-.6076-.7073-1.4896-1.4972-2.6889-2.0395.5251-.1066 1.2328-.2035 2.0244-.1859 2.0515.0456 3.6746.8135 4.8242 2.2824a.908.908 0 0 1 .0667.1002c.7231 1.3556-.2762 6.2751-2.9867 10.5405zm-8.8166-6.1162c-.025.1794-.3089.4225-.6211.4225a.5821.5821 0 0 1-.0809-.0056c-.1873-.026-.3765-.144-.5059-.3156-.0458-.0605-.1203-.178-.1055-.2844.0055-.0401.0261-.0985.0925-.1488.1182-.0894.3518-.1226.6096-.0867.3163.0441.6426.1938.6113.4186zm7.9305-.4114c.0111.0792-.049.201-.1531.3102-.0683.0717-.212.1961-.4079.2232a.5456.5456 0 0 1-.075.0052c-.2935 0-.5414-.2344-.5607-.3717-.024-.1765.2641-.3106.5611-.352.297-.0414.6111.0088.6356.1851z',
  },
  {
    name: 'Python',
    path: 'M11.858 0c-.978.005-1.913.088-2.736.234C6.7.662 6.26 1.558 6.26 3.21v2.182h5.725v.727H4.111c-1.664 0-3.121 1-3.577 2.903-.526 2.181-.549 3.542 0 5.82.407 1.694 1.379 2.902 3.043 2.902h1.969v-2.616c0-1.89 1.635-3.557 3.576-3.557h5.72c1.591 0 2.862-1.31 2.862-2.91v-5.45c0-1.553-1.309-2.718-2.863-2.977A18 18 0 0 0 11.858 0M8.762 1.755c.591 0 1.074.491 1.074 1.095 0 .601-.483 1.087-1.074 1.087A1.08 1.08 0 0 1 7.688 2.85c0-.604.48-1.095 1.074-1.095m9.656 4.364v2.543c0 1.971-1.671 3.63-3.577 3.63H9.122c-1.566 0-2.862 1.34-2.862 2.91v5.452c0 1.551 1.349 2.464 2.862 2.91 1.813.532 3.55.628 5.72 0 1.44-.418 2.862-1.258 2.862-2.91V18.47h-5.719v-.727h8.582c1.664 0 2.284-1.16 2.862-2.903.598-1.793.573-3.518 0-5.819-.41-1.656-1.196-2.903-2.862-2.903zm-3.216 13.807a1.08 1.08 0 0 1 1.074 1.088c0 .604-.48 1.094-1.074 1.094-.592 0-1.075-.49-1.075-1.094 0-.601.483-1.088 1.075-1.088',
  },
  {
    name: 'GitHub',
    path: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  },
  {
    name: 'Figma',
    path: 'M15.852 8.981h-4.588V0h4.588c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.491-4.49 4.491zM12.735 7.51h3.117c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-3.117V7.51zm0 1.471H8.148c-2.476 0-4.49-2.014-4.49-4.49S5.672 0 8.148 0h4.588v8.981zm-4.587-7.51c-1.665 0-3.019 1.355-3.019 3.019s1.354 3.02 3.019 3.02h3.117V1.471H8.148zm4.587 15.019H8.148c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h4.588v8.98zM8.148 8.981c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h3.117V8.981H8.148zM8.172 24c-2.489 0-4.515-2.014-4.515-4.49s2.014-4.49 4.49-4.49h4.588v4.441c0 2.503-2.047 4.539-4.563 4.539zm-.024-7.51a3.023 3.023 0 0 0-3.019 3.019c0 1.665 1.365 3.019 3.044 3.019 1.705 0 3.093-1.376 3.093-3.068v-2.97H8.148zm7.704 0h-.098c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h.098c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.49-4.49 4.49zm-.097-7.509c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h.098c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-.098z',
  },
  {
    name: 'Gemini',
    path: 'M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81',
  },
  {
    name: 'Three.js',
    path: 'M.38 0a.268.268 0 0 0-.256.332l2.894 11.716a.268.268 0 0 0 .01.04l2.89 11.708a.268.268 0 0 0 .447.128L23.802 7.15a.268.268 0 0 0-.112-.45l-5.784-1.667a.268.268 0 0 0-.123-.035L6.38 1.715a.268.268 0 0 0-.144-.04L.456.01A.268.268 0 0 0 .38 0zm.374.654L5.71 2.08 1.99 5.664zM6.61 2.34l4.864 1.4-3.65 3.515zm-.522.12l1.217 4.926-4.877-1.4zm6.28 1.538l4.878 1.404-3.662 3.53zm-.52.13l1.208 4.9-4.853-1.392zm6.3 1.534l4.947 1.424-3.715 3.574zm-.524.12l1.215 4.926-4.876-1.398zm-15.432.696l4.964 1.424-3.726 3.586zM8.047 8.15l4.877 1.4-3.66 3.527zm-.518.137l1.236 5.017-4.963-1.432zm6.274 1.535l4.965 1.425-3.73 3.586zm-.52.127l1.235 5.012-4.958-1.43zm-9.63 2.438l4.873 1.406-3.656 3.523zm5.854 1.687l4.863 1.403-3.648 3.51zm-.54.04l1.214 4.927-4.875-1.4zm-3.896 4.02l5.037 1.442-3.782 3.638z',
  },
];

interface BallBody extends Matter.Body {
  ic?: number;
}

export interface BallPitLoaderProps {
  /** Whether the underlying Three.js 3D desk scene has completed its initial build & render */
  sceneReady: boolean;
  /** Called ~250ms after clicking Enter (when dark curtain fades and balls fall away) */
  onRevealStart?: () => void;
  /** Called once balls have cleared off-screen and fade finishes */
  onComplete?: () => void;
}

const MIN_DISPLAY_MS = 2000;
const STEP_MS = 1000 / 60;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export const BallPitLoader: React.FC<BallPitLoaderProps> = ({
  sceneReady,
  onRevealStart,
  onComplete,
}) => {
  const { progress: preloadProgress, deskReady } = useProgress();
  const { isMuted, hasStarted, isPlaying, toggleMute } = useAudio();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pctRef = useRef<HTMLDivElement | null>(null);
  const lineRef = useRef<HTMLDivElement | null>(null);

  const [showEnter, setShowEnter] = useState(false);
  const [darkOut, setDarkOut] = useState(false);
  const [entering, setEntering] = useState(false);

  // Sync reactive React props into mutable refs for the 60 Hz physics loop
  const realProgressRef = useRef(0);
  const sceneReadyRef = useRef(false);
  const mutedRef = useRef(false);

  useEffect(() => {
    const ready = sceneReady && deskReady;
    sceneReadyRef.current = ready;
    realProgressRef.current = ready ? 100 : Math.min(99, preloadProgress);
  }, [preloadProgress, deskReady, sceneReady]);

  useEffect(() => {
    // Respect HOUSE mute toggle (or explicit pause if audio session had started)
    mutedRef.current = isMuted || (hasStarted && !isPlaying);
  }, [isMuted, hasStarted, isPlaying]);

  const actionsRef = useRef<{ triggerEnter: () => void } | null>(null);
  const onRevealRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onRevealRef.current = onRevealStart;
    onCompleteRef.current = onComplete;
  }, [onRevealStart, onComplete]);

  const handleEnter = useCallback(() => {
    actionsRef.current?.triggerEnter();
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isReduced = mq.matches;

    const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint, Events, Sleeping } = Matter;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    let W = window.innerWidth;
    let H = window.innerHeight;
    let R = 34;
    let nFull = 200;
    let floor: Matter.Body | null = null;
    let walls: Matter.Body[] = [];
    let balls: BallBody[] = [];
    let sprites: HTMLCanvasElement[] = [];
    let shadowCanvas: HTMLCanvasElement | null = null;
    let order: number[] = [];

    let state: 'loading' | 'ready' | 'leaving' | 'done' = 'loading';
    let run = 0;
    let shown = 0;
    const t0 = performance.now();
    let t100 = 0;
    let extra = 0;
    let leftAt = 0;
    let fc = 0;
    let lastTick = 0;
    let slowFpsMs = 0;
    let fpsCapped = false;
    let ac: AudioContext | null = null;
    let userClicked = false;
    let rafId = 0;
    let disposed = false;

    const engine = Engine.create({
      enableSleeping: true,
      positionIterations: 6,
      velocityIterations: 4,
    });
    engine.gravity.y = 1.1;

    const mouse = Mouse.create(cv);
    mouse.pixelRatio = dpr;
    const mc = MouseConstraint.create(engine, {
      mouse,
      constraint: { stiffness: 0.2, damping: 0.12, render: { visible: false } },
    });
    Composite.add(engine.world, mc);

    const unlockAudio = () => {
      userClicked = true;
      if (mutedRef.current) return;
      if (!ac) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          ac = new AudioCtx();
        }
      }
      if (ac && ac.state === 'suspended') {
        ac.resume().catch(() => {});
      }
    };

    const playTick = (intensity: number) => {
      if (!ac || ac.state !== 'running' || mutedRef.current || !userClicked) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const nowT = ac.currentTime;
      osc.frequency.value = rand(170, 330);
      gain.gain.setValueAtTime(0.035 * intensity, nowT);
      gain.gain.exponentialRampToValueAtTime(0.0001, nowT + 0.07);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(nowT);
      osc.stop(nowT + 0.08);
    };

    Events.on(mc, 'startdrag', () => {
      unlockAudio();
      balls.forEach((b) => Sleeping.set(b, false));
    });

    Events.on(engine, 'collisionStart', (ev) => {
      if (!userClicked || mutedRef.current || !ac || ac.state !== 'running') return;
      const now = performance.now();
      if (now - lastTick < 28) return;
      for (const pair of ev.pairs) {
        const a = pair.bodyA;
        const b = pair.bodyB;
        const v = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
        if (v > 2.5) {
          playTick(Math.min(1, v / 14));
          lastTick = now;
          break;
        }
      }
    });

    const buildSpritesAndBounds = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const small = W < 700;
      const cap = small ? 52 : 92;
      let r = small ? 42 : 44;
      const need = (W * H * 0.72) / (Math.PI * r * r);
      if (need > cap) {
        r = Math.sqrt((W * H * 0.72) / (Math.PI * cap));
      }
      R = r;
      nFull = Math.min(cap, Math.ceil(need));

      walls.forEach((w) => Composite.remove(engine.world, w));
      const t = 200;
      const wallOpts: Matter.IChamferableBodyDefinition = {
        isStatic: true,
        friction: 0.3,
        restitution: 0.2,
      };
      floor = Bodies.rectangle(W / 2, H + t / 2, W * 3, t, wallOpts);
      walls = [
        floor,
        Bodies.rectangle(-t / 2, H / 2 - H * 2, t, H * 6, wallOpts),
        Bodies.rectangle(W + t / 2, H / 2 - H * 2, t, H * 6, wallOpts),
      ];
      Composite.add(engine.world, walls);

      const size = (R * 2 + 24) * dpr;
      sprites = BALL_LOADER_ICONS.map(({ path }) => {
        const c = document.createElement('canvas');
        c.width = c.height = size;
        const g = c.getContext('2d')!;
        const mid = size / 2;

        g.beginPath();
        g.arc(mid, mid, R * dpr, 0, Math.PI * 2);
        g.fillStyle = '#f3f3f1';
        g.fill();
        g.lineWidth = dpr;
        g.strokeStyle = 'rgba(0,0,0,0.14)';
        g.stroke();

        const k = ((R * 1.05) / 24) * dpr;
        g.translate(mid - 12 * k, mid - 12 * k);
        g.scale(k, k);
        g.fillStyle = '#1a1a1f';
        g.fill(new Path2D(path));
        return c;
      });

      const sh = document.createElement('canvas');
      sh.width = sh.height = size;
      const sg = sh.getContext('2d')!;
      sg.shadowColor = 'rgba(0,0,0,0.42)';
      sg.shadowBlur = 9 * dpr;
      sg.shadowOffsetY = 4 * dpr;
      sg.beginPath();
      sg.arc(size / 2, size / 2, (R - 1) * dpr, 0, Math.PI * 2);
      sg.fillStyle = '#000';
      sg.fill();
      shadowCanvas = sh;
    };

    const spawn = (x: number, y: number, vx: number, vy: number) => {
      if (fpsCapped || isReduced) return;
      const b = Bodies.circle(x, y, R, {
        restitution: rand(0.28, 0.42),
        friction: 0.35,
        frictionStatic: 0.7,
        frictionAir: 0.004,
        density: 0.0012,
        slop: 0.02,
        sleepThreshold: 70,
      }) as BallBody;
      b.ic = order[balls.length % order.length];
      Body.setVelocity(b, { x: vx, y: vy });
      Body.setAngularVelocity(b, rand(-0.08, 0.08));
      Composite.add(engine.world, b);
      balls.push(b);
    };

    const fizzTimers: number[] = [];
    const clearFizzTimers = () => {
      while (fizzTimers.length) {
        const id = fizzTimers.pop();
        if (id !== undefined) window.clearTimeout(id);
      }
    };

    const beginPit = () => {
      const id = ++run;
      clearFizzTimers();
      buildSpritesAndBounds();
      balls.forEach((b) => Composite.remove(engine.world, b));
      balls = [];
      order = [...Array(BALL_LOADER_ICONS.length).keys()].sort(() => Math.random() - 0.5);
      extra = 0;
      fc = 0;
      slowFpsMs = 0;
      fpsCapped = false;

      if (!isReduced && state === 'loading') {
        // Gentle staggered 10-ball launch burst without starving main-thread frame pacing
        for (let i = 0; i < 10; i++) {
          const tid = window.setTimeout(() => {
            if (!disposed && id === run && state !== 'leaving') {
              spawn(W / 2 + rand(-50, 50), H - R - 4, rand(-5, 5), -rand(16, 23));
            }
          }, 260 + i * 55);
          fizzTimers.push(tid);
        }
      }
    };

    const topUp = () => {
      if (fpsCapped || isReduced) return;
      const cols = Math.max(1, Math.ceil(W / (R * 2)));
      const tops = new Array<number>(cols).fill(1e9);
      for (const b of balls) {
        const col = Math.min(cols - 1, Math.max(0, Math.floor(b.position.x / (R * 2))));
        tops[col] = Math.min(tops[col], b.position.y - R);
      }
      tops.forEach((t, col) => {
        if (t > H * 0.08 && extra < 80) {
          extra += 1;
          spawn(col * R * 2 + R, -R * 2, 0, 3);
        }
      });
    };

    let revealTimer: number | null = null;
    const triggerEnter = () => {
      if (state !== 'ready') return;
      state = 'leaving';
      setEntering(true);
      setShowEnter(false);
      unlockAudio();
      clearFizzTimers();
      leftAt = performance.now();

      if (floor) {
        Composite.remove(engine.world, floor);
        floor = null;
      }
      balls.forEach((b) => {
        Sleeping.set(b, false);
        Body.setVelocity(b, { x: rand(-2, 2), y: rand(0, 3) });
      });

      if (isReduced) {
        setDarkOut(true);
        onRevealRef.current?.();
        revealTimer = window.setTimeout(() => {
          state = 'done';
          onCompleteRef.current?.();
        }, 550);
        return;
      }

      revealTimer = window.setTimeout(() => {
        setDarkOut(true);
        onRevealRef.current?.();
      }, 250);
    };
    actionsRef.current = { triggerEnter };

    // Pointer nudge + click-to-unlock audio
    let px = -999;
    let py = -999;
    let pt = 0;

    const onPointerMove = (e: PointerEvent) => {
      const n = performance.now();
      const dt = Math.max(8, n - pt);
      const first = px < -900;
      const vx = first ? 0 : ((e.clientX - px) / dt) * 16;
      const vy = first ? 0 : ((e.clientY - py) / dt) * 16;
      px = e.clientX;
      py = e.clientY;
      pt = n;
      if (mc.body || isReduced) return;
      for (const b of balls) {
        const dx = b.position.x - px;
        const dy = b.position.y - py;
        const d = Math.hypot(dx, dy);
        const limit = R + 60;
        if (d < limit) {
          const f = (1 - d / limit) ** 2;
          Sleeping.set(b, false);
          Body.setVelocity(b, {
            x: b.velocity.x + vx * 0.22 * f,
            y: b.velocity.y + vy * 0.22 * f,
          });
        }
      }
    };

    const onPointerDown = () => {
      unlockAudio();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && state === 'ready') {
        e.preventDefault();
        triggerEnter();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMute();
        if (ac) {
          if (mutedRef.current && ac.state === 'running') {
            ac.suspend().catch(() => {});
          } else if (!mutedRef.current && ac.state === 'suspended' && userClicked) {
            ac.resume().catch(() => {});
          }
        }
      }
    };

    let resizeTimer: number | null = null;
    const onResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!disposed && state !== 'done') {
          buildSpritesAndBounds();
        }
      }, 250);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    beginPit();

    let lastFrame = performance.now();
    let acc = 0;

    const frame = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(frame);

      const rawDt = now - lastFrame;
      // Strict 34ms cap (<=2 physics substeps) prevents spiral-of-death frame drops mid-load (17%-72%)
      const dt = Math.min(34, rawDt);
      lastFrame = now;

      if (state === 'done') return;

      // Monitor sustained <40 fps after brief warm-up -> stop adding balls cleanly
      if (now - t0 > 650 && state === 'loading') {
        if (rawDt > 25) {
          slowFpsMs += dt;
          if (slowFpsMs >= 420) {
            fpsCapped = true;
          }
        } else {
          slowFpsMs = Math.max(0, slowFpsMs - dt * 0.5);
        }
      }

      if (state === 'loading' || state === 'ready') {
        const real = realProgressRef.current;
        // Pace ease cap smoothly across at least 1.5s so whole integers 0..100% read cleanly
        const elapsedTargetCap = ((now - t0) / 1500) * 100;
        const targetVal = sceneReadyRef.current
          ? Math.min(100, Math.max(real, elapsedTargetCap))
          : Math.min(real, Math.max(25, elapsedTargetCap));
        // Never exceed real progress value
        const clampedTarget = Math.min(real, targetVal);

        shown += (clampedTarget - shown) * 0.08;
        if (shown > real) shown = real;
        if (real >= 100 && clampedTarget >= 100 && shown > 99.6) {
          shown = 100;
        }

        const wholePct = Math.max(0, Math.min(100, Math.floor(shown)));
        if (pctRef.current) {
          pctRef.current.textContent = `${wholePct}%`;
        }
        if (lineRef.current) {
          lineRef.current.style.width = `${shown.toFixed(1)}%`;
        }

        if (wholePct >= 100 && sceneReadyRef.current) {
          if (!t100) t100 = now;
          if (state === 'loading' && now - t0 >= MIN_DISPLAY_MS) {
            state = 'ready';
            setShowEnter(true);
          }
        }

        if (!isReduced && !fpsCapped) {
          const desiredCount = Math.round((shown / 100) * nFull);
          let spawnedThisFrame = 0;
          while (balls.length < desiredCount && spawnedThisFrame++ < 2) {
            spawn(rand(R, W - R), -R * 2 - rand(0, 60), rand(-1.5, 1.5), rand(1, 3.5));
          }
          if (wholePct >= 100 && now - t100 < 3500 && ++fc % 24 === 0) {
            topUp();
          }
        }
      }

      if (isReduced) return;

      acc += dt;
      while (acc >= STEP_MS) {
        Engine.update(engine, STEP_MS);
        acc -= STEP_MS;
        for (const b of balls) {
          const s = Math.hypot(b.velocity.x, b.velocity.y);
          if (s > 26) {
            Body.setVelocity(b, {
              x: (b.velocity.x * 26) / s,
              y: (b.velocity.y * 26) / s,
            });
          }
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const offset = R + 12;
      const size = offset * 2;
      for (const b of balls) {
        const x = b.position.x;
        const y = b.position.y;
        if (shadowCanvas) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.drawImage(shadowCanvas, x - offset, y - offset, size, size);
        }
        const sprite = sprites[b.ic ?? 0];
        if (sprite) {
          const cos = Math.cos(b.angle) * dpr;
          const sin = Math.sin(b.angle) * dpr;
          ctx.setTransform(cos, sin, -sin, cos, x * dpr, y * dpr);
          ctx.drawImage(sprite, -offset, -offset, size, size);
        }
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (
        state === 'leaving' &&
        (now - leftAt > 3500 || balls.every((b) => b.position.y > H + R * 2))
      ) {
        state = 'done';
        balls.forEach((b) => Composite.remove(engine.world, b));
        balls = [];
        onCompleteRef.current?.();
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearFizzTimers();
      if (revealTimer !== null) window.clearTimeout(revealTimer);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      Composite.clear(engine.world, false, true);
      Engine.clear(engine);
      if (ac) {
        ac.close().catch(() => {});
      }
    };
  }, [toggleMute]);

  return (
    <div
      data-testid="ball-pit-loader"
      className="fixed inset-0 z-[55] select-none pointer-events-none"
    >
      <style>{`
        .ball-pit-line { display: none; }
        @media (prefers-reduced-motion: reduce) {
          .ball-pit-line { display: block; }
          .ball-pit-canvas { display: none; }
        }
      `}</style>
      {/* Flat dark backdrop fading cleanly once Enter is triggered */}
      <div
        data-testid="ball-pit-backdrop"
        aria-hidden="true"
        className={`fixed inset-0 bg-[#0e0e12] ${
          darkOut ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
        }`}
        style={{ transition: 'opacity 0.9s 0.15s ease' }}
      />

      {/* Interactive Matter.js 2D canvas (hidden under prefers-reduced-motion) */}
      <canvas
        ref={canvasRef}
        data-testid="ball-pit-canvas"
        className={`ball-pit-canvas fixed inset-0 w-full h-full touch-none ${
          entering ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      />

      {/* Top-left monospace percentage only (announced politely for assistive tech) */}
      {!entering && (
        <div
          ref={pctRef}
          data-testid="ball-pit-pct"
          aria-live="polite"
          className="fixed left-7 top-5 z-[57] font-mono text-[22px] tracking-[0.1em] text-white mix-blend-difference pointer-events-none tabular-nums"
        >
          0%
        </div>
      )}

      {/* Thin progress line for prefers-reduced-motion only */}
      {!entering && (
        <div
          ref={lineRef}
          data-testid="ball-pit-reduced-line"
          className="ball-pit-line fixed left-0 bottom-0 h-[2px] bg-white z-[57] pointer-events-none"
          style={{ width: '0%' }}
        />
      )}

      {/* Same Uiverse physical keycap style as Landing Page "Welcome", faded in at 100% */}
      <div
        data-testid="ball-pit-enter-wrap"
        className={`fixed left-1/2 bottom-11 z-[58] -translate-x-1/2 transition-all duration-500 ${
          showEnter
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        <UiverseButton
          label="Enter"
          onClick={handleEnter}
          isPressed={entering}
        />
      </div>
    </div>
  );
};

export default BallPitLoader;
