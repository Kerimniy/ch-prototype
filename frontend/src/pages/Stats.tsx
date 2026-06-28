import React, { useState } from "react";
import { Server, Cpu, HardDrive, Globe, User2 } from "lucide-react"; 
import { useEffect } from "react";
export default function StatsPage() {

  const [cpu, setCpu] = useState(0)
  const [ram, setRam] = useState(0)
  const [disk, setDisk] = useState(0)
  
  const [vpsCount, setVpsCount] = useState(0)
  const [domainCount, setDomainCount] = useState(0)
  const [userCount, setUserCount] = useState(0)

  useEffect(()=>{
    fetch("/api/stats/get").then((res) => { return res.json() }).then((data) => { 
      console.log(data)
      setCpu(data.vcpuCount)
      setRam(data.ramCount)
      setDisk(data.diskCount)
      setVpsCount(data.vpsCount)
      setDomainCount(data.domainCount)
      setUserCount(data.userCount)
    })
  },[])

  let stats = [
    { id: 1, title: "vCPU Reserved", value: cpu, label: "Ядер активно", icon: Cpu },
    { id: 2, title: "Memory Load", value: `${ram} GB`, label: "Зарезервировано ОЗУ", icon: HardDrive },
    { id: 3, title: "Storage Load", value: `${disk} GB`, label: "Зарезервировано хранилища", icon: HardDrive },
    { id: 4, title: "Domains Registered", value: domainCount, label: "Активные зоны", icon: Globe },
    { id: 5, title: "Active VPS", value: vpsCount, label: "Онлайн инстансов", icon: Server },
    { id: 6, title: "Users", value: userCount, label: "Пользователе ", icon: User2 },

  ];

  return (
    <div className="p-6 w-full space-y-6">
     
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Статистика</h1>
      </div>

      <div className="grid gap-6 w-full grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
        
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div 
              key={item.id} 
              className="rounded-xl border bg-card text-card-foreground shadow p-6 flex flex-col justify-between"
            >
              <div className="flex flex-row items-center justify-between space-y-0 pb-2">
                <h3 className="tracking-tight text-sm font-medium text-muted-foreground">
                  {item.title}
                </h3>
                <Icon className="h-5 w-5 text-muted-foreground" />
              </div>
              
              <div className="mt-2">
                <div className="text-3xl font-bold tracking-tight">
                  {item.value}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {item.label}
                </p>
              </div>
            </div>
          );
        })}

      </div>
    </div>
  );
}