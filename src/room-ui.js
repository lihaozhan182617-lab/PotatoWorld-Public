import './room-ui.css';

const paths={
 menuKey:'M3 6h18M3 12h13M3 18h18',
 explore:'M2 10 22 2l-8 20-3-9zM11 13 22 2',
 discover:'M12 2a10 10 0 1 0 .01 0M16 8l-6 2-2 6 6-2z',
 room:'M3 21V11a9 9 0 0 1 18 0v10H3M12 2v19M3 13h18',
 lower:'M3 5h4v14H3zM8 4h4v15H8zM13 6l4-1 4 13-4 1zM2 21h20',
 upper:'M2 17h20M4 20v-3M20 20v-3M6 17V6h4v11M11 17V3h4v14M16 7l4 9',
 rock:'M2 19 8 7l4 6 4-9 6 15ZM6 11l3 1 1-2',
 cake:'M3 20h18V10H3zM3 14q3 3 6 0 3 3 6 0 3 3 6 0M12 10V6m0-2V2',
 saw:'M3 18 16 5a3 3 0 0 1 4 4L7 22zM6 14l-2-2m5-1-2-2m5-1-2-2M7 18l10-10',
 drink:'M4 8h16l-2 13H6zM12 8l2-5h5M5 12h14',
 tags:'M3 3h9l10 10-9 9L3 12zM8 7a1 1 0 1 0 .1 0',
 mouseStory:'M6 10a4 4 0 1 1 5-4h2a4 4 0 1 1 5 4c4 11-16 11-12 0M9 11v1m6-1v1m-4 3h2',
 headset:'M3 15v-4a9 9 0 0 1 18 0v4M3 13h4v7H3zM17 13h4v7h-4z',
 mirror:'M12 2a7 8 0 1 0 .01 0M12 18v4m-4 0h8M10 10l3-4'
};
for(const [id,d] of Object.entries(paths)){
 const button=document.querySelector('#'+id+', [data-view="'+id+'"]');
 if(!button.querySelector('svg'))button.insertAdjacentHTML('afterbegin','<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>');
}
