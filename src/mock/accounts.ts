export type UserRole = 'admin' | 'operator' | 'auditor'

export interface MockUser {
  username: string
  password: string
  name: string
  role: UserRole
  roleLabel: string
}

export const mockUsers: MockUser[] = [
  {
    username: 'admin',
    password: 'admin123',
    name: '运营管理员',
    role: 'admin',
    roleLabel: '管理员'
  },
  {
    username: 'operator',
    password: 'operator123',
    name: '车场值班员',
    role: 'operator',
    roleLabel: '值班员'
  },
  {
    username: 'auditor',
    password: 'auditor123',
    name: '财务稽核员',
    role: 'auditor',
    roleLabel: '稽核员'
  }
]
