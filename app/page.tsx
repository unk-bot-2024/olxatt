"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { PlayIcon, PauseIcon, RefreshCwIcon } from "lucide-react"

interface MonitorLog {
  timestamp: Date
  status: "success" | "error"
  message: string
}

export default function OLXMonitor() {
  const [isMonitoring, setIsMonitoring] = useState(false)
  const [interval, setInterval] = useState("60") // em segundos
  const [logs, setLogs] = useState<MonitorLog[]>([])
  const [nextCheck, setNextCheck] = useState<number | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const countdownRef = useRef<NodeJS.Timeout | null>(null)

  const intervalOptions = [
    { value: "30", label: "30 segundos" },
    { value: "60", label: "1 minuto" },
    { value: "120", label: "2 minutos" },
    { value: "300", label: "5 minutos" },
    { value: "600", label: "10 minutos" },
    { value: "1800", label: "30 minutos" },
    { value: "3600", label: "1 hora" },
  ]

  const addLog = (status: "success" | "error", message: string) => {
    setLogs((prev) => [
      { timestamp: new Date(), status, message },
      ...prev.slice(0, 49), // mantém apenas os últimos 50 logs
    ])
  }

  const checkOLX = async () => {
    try {
      addLog("success", "Iniciando verificação...")

      // Aqui você faria a requisição real para a API do OLX
      // Por enquanto, vou simular uma verificação
      const response = await fetch("/api/check-olx")

      if (response.ok) {
        const data = await response.json()
        addLog("success", `Verificação concluída. ${data.count || 0} anúncios encontrados.`)
      } else {
        addLog("error", "Erro ao verificar OLX")
      }
    } catch (error) {
      addLog("error", `Erro na verificação: ${error instanceof Error ? error.message : "Erro desconhecido"}`)
    }
  }

  const startMonitoring = () => {
    setIsMonitoring(true)
    addLog(
      "success",
      `Monitoramento iniciado (intervalo: ${intervalOptions.find((opt) => opt.value === interval)?.label})`,
    )

    // Primeira verificação imediata
    checkOLX()

    // Configura o intervalo
    const intervalMs = Number.parseInt(interval) * 1000
    setNextCheck(intervalMs / 1000)

    intervalRef.current = setInterval(() => {
      checkOLX()
      setNextCheck(intervalMs / 1000)
    }, intervalMs)
  }

  const stopMonitoring = () => {
    setIsMonitoring(false)
    setNextCheck(null)

    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    if (countdownRef.current) {
      clearInterval(countdownRef.current)
      countdownRef.current = null
    }

    addLog("success", "Monitoramento pausado")
  }

  const toggleMonitoring = () => {
    if (isMonitoring) {
      stopMonitoring()
    } else {
      startMonitoring()
    }
  }

  // Countdown para próxima verificação
  useEffect(() => {
    if (isMonitoring && nextCheck !== null) {
      countdownRef.current = setInterval(() => {
        setNextCheck((prev) => {
          if (prev === null || prev <= 1) return null
          return prev - 1
        })
      }, 1000)
    }

    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current)
      }
    }
  }, [isMonitoring, nextCheck])

  // Cleanup ao desmontar
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (countdownRef.current) clearInterval(countdownRef.current)
    }
  }, [])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white">Monitor OLX</h1>
          <p className="text-muted-foreground">Monitore anúncios do OLX automaticamente</p>
        </div>

        {/* Controles */}
        <Card>
          <CardHeader>
            <CardTitle>Controles de Monitoramento</CardTitle>
            <CardDescription>Configure e controle o monitoramento de anúncios</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Switch de Monitoramento */}
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div className="space-y-1">
                <Label htmlFor="monitoring-switch" className="text-base font-semibold">
                  Status do Monitoramento
                </Label>
                <p className="text-sm text-muted-foreground">
                  {isMonitoring ? "Monitoramento ativo" : "Monitoramento pausado"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Switch id="monitoring-switch" checked={isMonitoring} onCheckedChange={toggleMonitoring} />
                <Button size="icon" variant={isMonitoring ? "destructive" : "default"} onClick={toggleMonitoring}>
                  {isMonitoring ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            {/* Seletor de Intervalo */}
            <div className="space-y-3">
              <Label htmlFor="interval-select" className="text-base font-semibold">
                Intervalo de Verificação
              </Label>
              <Select value={interval} onValueChange={setInterval} disabled={isMonitoring}>
                <SelectTrigger id="interval-select">
                  <SelectValue placeholder="Selecione o intervalo" />
                </SelectTrigger>
                <SelectContent>
                  {intervalOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isMonitoring && (
                <p className="text-sm text-muted-foreground">Pause o monitoramento para alterar o intervalo</p>
              )}
            </div>

            {/* Próxima Verificação */}
            {isMonitoring && nextCheck !== null && (
              <div className="flex items-center justify-between p-4 bg-primary/10 rounded-lg border border-primary/20">
                <div className="flex items-center gap-2">
                  <RefreshCwIcon className="h-5 w-5 text-primary animate-spin" />
                  <span className="font-medium">Próxima verificação em:</span>
                </div>
                <Badge variant="secondary" className="text-lg font-mono">
                  {formatTime(nextCheck)}
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Logs */}
        <Card>
          <CardHeader>
            <CardTitle>Histórico de Verificações</CardTitle>
            <CardDescription>Últimas {logs.length} verificações realizadas</CardDescription>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>Nenhuma verificação realizada ainda</p>
                <p className="text-sm mt-2">Inicie o monitoramento para começar</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {logs.map((log, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                  >
                    <Badge variant={log.status === "success" ? "default" : "destructive"} className="mt-0.5">
                      {log.status === "success" ? "✓" : "✗"}
                    </Badge>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{log.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">{log.timestamp.toLocaleString("pt-BR")}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
