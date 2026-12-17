// API SIMULADA PARA DEMOSTRACIÓN. No conecta con servidores ni servicios reales.
(() => {
  const KEY='barberPanelDemo_v1';
  const today=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
  const plus=(n,h='17:00')=>`${new Date(Date.now()+n*86400000).toISOString().slice(0,10)}T${h}:00-05:00`;
  const defaults=()=>{
    const clients=[
      {id:1,full_name:'Carlos Ramírez',phone:'987654321',created_at:plus(-18,'10:00')},
      {id:2,full_name:'Luis Mendoza',phone:'912345678',created_at:plus(-12,'11:00')},
      {id:3,full_name:'Andrés Torres',phone:'999888777',created_at:plus(-7,'12:00')},
      {id:4,full_name:'Diego Flores',phone:'966554433',created_at:plus(-3,'13:00')}
    ];
    const services=[
      {id:1,name:'Corte clásico',price:20,duration_minutes:45},
      {id:2,name:'Corte degradado (Fade)',price:30,duration_minutes:45},
      {id:3,name:'Corte + barba',price:40,duration_minutes:45},
      {id:4,name:'Perfilado de barba',price:40,duration_minutes:45}
    ];
    const appointments=[
      {id:101,client_id:1,service_id:1,appointment_start:plus(0,'17:00'),appointment_end:plus(0,'17:45'),price_at_booking:20,status:'confirmed',clients},
      {id:102,client_id:2,service_id:2,appointment_start:plus(0,'18:00'),appointment_end:plus(0,'18:45'),price_at_booking:30,status:'confirmed',clients},
      {id:103,client_id:3,service_id:3,appointment_start:plus(1,'16:00'),appointment_end:plus(1,'16:45'),price_at_booking:40,status:'confirmed',clients},
      {id:104,client_id:4,service_id:4,appointment_start:plus(2,'19:00'),appointment_end:plus(2,'19:45'),price_at_booking:40,status:'confirmed',clients}
    ].map(a=>({...a,clients:clients.find(c=>c.id===a.client_id)}));
    const payments=[
      {id:1,appointment_id:201,amount:30,status:'paid',payment_method:'cash',paid_at:plus(0,'09:00'),appointments:{clients:clients[0],services:services[1]}},
      {id:2,appointment_id:202,amount:40,status:'paid',payment_method:'yape',paid_at:plus(-1,'12:00'),appointments:{clients:clients[1],services:services[2]}},
      {id:3,appointment_id:203,amount:20,status:'paid',payment_method:'cash',paid_at:plus(-2,'15:00'),appointments:{clients:clients[2],services:services[0]}}
    ];
    const hours=Array.from({length:7},(_,weekday)=>({weekday,is_open:weekday!==2,opening_time:'12:00',closing_time:'23:30',break_start:'14:00',break_end:'15:00'}));
    return {clients,services,appointments,payments,isOpen:true,settings:{business_name:'Barbería Demo',address:'Dirección de ejemplo',minimum_advance_minutes:60,cancellation_limit_minutes:120,reminder_minutes:120},hours};
  };
  let db;try{db=JSON.parse(localStorage.getItem(KEY))||defaults()}catch{db=defaults()}
  const save=()=>localStorage.setItem(KEY,JSON.stringify(db));
  if(!localStorage.getItem(KEY))save();
  const response=(data,status=200)=>Promise.resolve(new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}}));
  const body=opts=>{try{return JSON.parse(opts.body||'{}')}catch{return {}}};
  window.fetch=(url,opts={})=>{
    const u=new URL(url,location.href), p=u.pathname.replace('/api',''), method=(opts.method||'GET').toUpperCase(), b=body(opts);
    if(!u.pathname.includes('/api/'))return Promise.reject(new Error('La demo no realiza conexiones externas.'));
    if(p==='/services')return response(db.services);
    if(p==='/clients')return response(db.clients);
    if(p==='/payments'){
      if(method==='GET')return response(db.payments);
    }
    if(p==='/payments/register'&&method==='POST'){
      const a=db.appointments.find(x=>String(x.id)===String(b.appointmentId));
      if(!a)return response({message:'Cita no encontrada'},404);
      const service=db.services.find(s=>s.id===a.service_id), client=db.clients.find(c=>c.id===a.client_id);
      const pay={id:Date.now(),appointment_id:a.id,amount:a.price_at_booking,status:'paid',payment_method:b.paymentMethod,paid_at:new Date().toISOString(),appointments:{clients:client,services:service}};
      db.payments.push(pay);save();return response({message:'Pago registrado correctamente',payment:pay});
    }
    if(p==='/appointments/by-date'){
      const start=u.searchParams.get('startDate'),end=u.searchParams.get('endDate');
      return response(db.appointments.filter(a=>a.appointment_start>=start&&a.appointment_start<=end));
    }
    if(p==='/appointments/status'){
      if(method==='GET')return response({acceptingAppointments:db.isOpen});
      if(method==='PATCH'){db.isOpen=!!b.isOpen;save();return response({acceptingAppointments:db.isOpen,message:'Estado de agenda actualizado (demo).'});}
    }
    if(p==='/appointments/settings'){
      if(method==='GET')return response(db.settings);
      if(method==='PATCH'){db.settings={...db.settings,...b};save();return response({message:'Configuración guardada en esta demo.'});}
    }
    if(p==='/appointments/business-hours'){
      if(method==='GET')return response(db.hours);
    }
    const hm=p.match(/^\/appointments\/business-hours\/(\d+)$/);
    if(hm&&method==='PATCH'){db.hours[Number(hm[1])]={...db.hours[Number(hm[1])],...b};save();return response({message:'Horario guardado en esta demo.'});}
    const am=p.match(/^\/appointments\/(\d+)\/(cancel|no-show|reschedule)$/);
    if(am&&method==='PATCH'){
      const a=db.appointments.find(x=>String(x.id)===am[1]);if(!a)return response({message:'Cita no encontrada'},404);
      if(am[2]==='cancel')a.status='cancelled';
      if(am[2]==='no-show')a.status='no_show';
      if(am[2]==='reschedule'){a.appointment_start=b.newAppointmentStart;a.appointment_end=new Date(new Date(b.newAppointmentStart).getTime()+45*60000).toISOString();}
      save();return response({message:'Cambios guardados en la demostración.'});
    }
    return response({message:'Ruta no disponible en la demo.'},404);
  };
})();
