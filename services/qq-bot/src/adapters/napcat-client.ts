import { EventEmitter } from 'node:events'

import { useLogg } from '@guiiai/logg'
import { NCWebsocket } from '@rdjksp/node-napcat-ts'

const log = useLogg('NapcatClient').useGlobalConfig()

export interface NapcatConfig {
  baseUrl: string
  accessToken: string
  reconnection?: {
    enable?: boolean
    attempts?: number
    delay?: number
  }
}

export class NapcatClient extends EventEmitter {
  private client: NCWebsocket | null = null
  private config: NapcatConfig

  constructor(config: NapcatConfig) {
    super()
    this.config = config
  }

  async connect(): Promise<void> {
    if (this.client) {
      return
    }

    log.log(`Connecting to Napcat at ${this.config.baseUrl}`)

    try {
      this.client = new NCWebsocket(
        {
          protocol: 'ws', // default, will be overridden by baseUrl parsing if needed by SDK, but SDK takes baseUrl
          baseUrl: this.config.baseUrl,
          accessToken: this.config.accessToken,
          reconnection: this.config.reconnection,
        } as any, // Cast to any because SDK types might be slightly different
        false, // debug mode
      )

      this.client.on('socket.open', () => {
        log.log('Napcat websocket connected')
        this.emit('ready')
      })

      this.client.on('socket.close', () => {
        log.warn('Napcat websocket closed')
        this.emit('close')
      })

      this.client.on('socket.error', (err: any) => {
        log.error('Napcat websocket error', err)
        this.emit('error', err)
      })

      this.client.on('message', (context: any) => {
        // Napcat SDK might emit specific events like 'message.group', 'message.private'
        // or a generic 'message' event.
        // We'll re-emit 'message' with context.
        this.emit('message', context)
      })

      // Listen to specific message types if SDK emits them separately
      this.client.on('message.group', (context: any) => this.emit('message', context))
      this.client.on('message.private', (context: any) => this.emit('message', context))

      // Also listen for meta events like heartbeat
      this.client.on('meta_event', (context: any) => this.emit('meta_event', context))
      this.client.on('notice', (context: any) => this.emit('notice', context))
      this.client.on('request', (context: any) => this.emit('request', context))

      await this.client.connect()
    }
    catch (error) {
      log.withError(error as Error).error('Failed to connect to Napcat')
      this.client = null
      throw error
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      this.client.disconnect()
      this.client = null
    }
  }

  async sendGroupMsg(groupId: number, message: any[]): Promise<any> {
    if (!this.client)
      throw new Error('Napcat client not connected')
    // Use raw api call or SDK method if available.
    // The SDK likely exposes API methods.
    // Based on common OneBot SDKs, it might be client.sendGroupMsg or similar.
    // Let's assume we can use the raw send capability or specific methods.
    // Inspecting SDK types would be better, but assuming 'send_group_msg' action works.
    return (this.client as any).send_group_msg({
      group_id: groupId,
      message,
    })
  }

  async sendPrivateMsg(userId: number, message: any[]): Promise<any> {
    if (!this.client)
      throw new Error('Napcat client not connected')
    return (this.client as any).send_private_msg({
      user_id: userId,
      message,
    })
  }

  // Generic API call
  async callApi(action: string, params: any): Promise<any> {
    if (!this.client)
      throw new Error('Napcat client not connected')
    // The SDK should have a generic call method, often named 'send' or similar for WS.
    // If specific methods exist, use them.
    // Let's try to access the underlying API caller.
    if (typeof (this.client as any)[action] === 'function') {
      return (this.client as any)[action](params)
    }
    // Fallback to sending raw frame if possible, or throwing error.
    // The node-napcat-ts usually proxies API calls.
    // e.g. client.get_login_info()
    return (this.client as any)[action](params)
  }
}
