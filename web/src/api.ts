import type { Query, MassModification, EntryChange, ListChange, Modification, Condition, GroupCountQuery, AggregateQuery, GroupAggregateQuery, Aggregate, SortPart, DataClassPath, DataClassPathPartial, QueryPartial, DeepPartial, Fetcher, Brand } from '@lightningkite/lightning-server-simplified'

export interface AddScore {
	game: Game.ID
	name: string
	sheet: ScoreSheet
	avatar: string
}

export interface AddedScore {
	score: Score.ID
	editKey: string
}

export interface AuthRequirements {
	options: Array<ProofOption>
	strengthRequired: number
}

export interface BulkRequest {
	path: string
	method: string
	body: string | null | undefined
}

export interface BulkResponse {
	result: string | null | undefined
	error: LSError | null | undefined
	durationMs: number
}

export interface CreateGame {
	playerCount: number
}

export type DataSize = Brand<number, "DataSize">

export interface EditScore {
	score: Score.ID
	editKey: string | null | undefined
	name: string
	sheet: ScoreSheet
	avatar: string
}

export type EmailAddress = string  // com.lightningkite.services.data.EmailAddress

export interface FinishProof {
	key: string
	password: string
}

export interface Game {
	_id: Game.ID
	owner: User.ID
	playerCount: number
	createdAt: Instant
}

export namespace Game {
	export type ID = Brand<Uuid, "Game.ID">
}

export interface GameSummary {
	game: Game
	players: Array<PlayerView>
}

export interface GameView {
	game: Game
	players: Array<PlayerView>
	complete: boolean
	isOwner: boolean
}

export type GrantedScope = Brand<string, "GrantedScope">

export interface HealthStatus {
	level: HealthStatus.Level
	checkedAt: Instant
	additionalMessage: string | null | undefined
}

export namespace HealthStatus {
	export type Level = "OK"| "WARNING"| "URGENT"| "ERROR"
}

export type HouseType = "Wood"| "Clay"| "Stone"

export interface IdAndAuthMethods<T> {
	id: T
	options: Array<ProofOption>
	strengthRequired: number
	refreshToken: string | null | undefined
	session: string | null | undefined
}

export type Instant = string  // kotlin.time.Instant

export interface LSError {
	http: number
	detail: string
	message: string
	data: string
	stackTrace: string | null | undefined
}

export interface LogInRequest {
	proofs: Array<Proof>
	label: string
	scopes: Array<GrantedScope>
	expires: Instant | null | undefined
}

export interface Mask<T> {
	pairs: Array<Pair<Condition<T>, Modification<T>>>
}

export interface ModelPermissions<T> {
	create: Condition<T>
	read: Condition<T>
	readMask: Mask<T>
	update: Condition<T>
	updateRestrictions: UpdateRestrictions<T>
	delete: Condition<T>
	maxQueryTimeMs: number
}

export interface Pair<T, T1> {
	first: T
	second: T1
}

export interface PlayerView {
	score: Score.ID
	name: string
	avatar: string
	sheet: ScoreSheet | null | undefined
	canEdit: boolean
}

export interface Proof {
	via: string
	strength: number
	property: string
	value: string
	at: Instant
	expiresAt: Instant | null | undefined
	signature: string
}

export interface ProofMethodInfo {
	via: string
	property: string | null | undefined
	strength: number
}

export interface ProofOption {
	method: ProofMethodInfo
	value: string | null | undefined
}

export interface ProofsCheckResult<T> {
	id: T
	options: Array<ProofOption>
	strengthRequired: number
	readyToLogIn: boolean
	maxExpiration: Instant | null | undefined
}

export interface ScoreSheet {
	fields: number
	pastures: number
	grain: number
	vegetables: number
	sheep: number
	boar: number
	cattle: number
	unusedSpaces: number
	fencedStables: number
	rooms: number
	house: HouseType
	familyMembers: number
	beggingCards: number
	cardPoints: number
	bonusPoints: number
}

export interface ServerHealth {
	serverId: string
	version: string
	memory: ServerHealth.Memory
	features: Record<string, HealthStatus>
	loadAverageCpu: number
}

export namespace ServerHealth {
	export interface Memory {
		max: DataSize
		total: DataSize
		free: DataSize
		systemAllocated: DataSize
		usage: number
	}
}

export interface Session<T, T1> {
	_id: Uuid
	secretHash: string
	derivedFrom: Uuid | null | undefined
	label: string | null | undefined
	subjectId: T1
	createdAt: Instant
	lastUsed: Instant
	expires: Instant | null | undefined
	stale: Instant | null | undefined
	terminated: Instant | null | undefined
	ips: Array<string>
	userAgents: Array<string>
	scopes: Array<GrantedScope>
}

export interface SetPlayerCount {
	game: Game.ID
	playerCount: number
}

export interface SubSessionRequest {
	label: string
	scopes: Array<GrantedScope>
	oauthClient: string | null | undefined
	expires: Instant | null | undefined
}

export interface UpdateProfile {
	name: string
	avatar: string
}

export interface UpdateRestrictions<T> {
	mode: UpdateRestrictions.Mode
	fields: Array<UpdateRestrictions.Part<T>>
}

export namespace UpdateRestrictions {
	export type Mode = "Blacklist"| "Whitelist"

	export interface Part<T> {
		property: DataClassPathPartial<T>
		requires: Condition<T>
		limitedTo: Condition<T>
	}
}

export interface User {
	_id: User.ID
	email: EmailAddress
	name: string
	avatar: string
	role: UserRole
}

export namespace User {
	export type ID = Brand<Uuid, "User.ID">
}

export type UserRole = "User"| "Admin"| "Root"

export type Uuid = string  // kotlin.uuid.Uuid

export interface ViewGame {
	game: string
	editKeys: Array<string>
}

export namespace Score {
	export type ID = Brand<Uuid, "Score.ID">
}




export interface Api {

	readonly user: {
		updateProfile(input: UpdateProfile): Promise<User>
		list(input: Query<User>): Promise<Array<User>>
		insert(input: User): Promise<User>
		permissions(): Promise<ModelPermissions<User>>
		queryPartial(input: QueryPartial<User>): Promise<Array<Partial<User>>>
		groupAggregate2(input: GroupAggregateQuery<User>): Promise<Record<string, number | null | undefined>>
		groupAggregate(input: GroupAggregateQuery<User>): Promise<Record<string, number | null | undefined>>
		query(input: Query<User>): Promise<Array<User>>
		count(input: Condition<User>): Promise<number>
		groupCount(input: GroupCountQuery<User>): Promise<Record<string, number>>
		insertBulk(input: Array<User>): Promise<Array<User>>
		bulkReplace(input: Array<User>): Promise<Array<User>>
		bulkModify(input: MassModification<User>): Promise<number>
		groupCount2(input: GroupCountQuery<User>): Promise<Record<string, number>>
		bulkDelete(input: Condition<User>): Promise<number>
		aggregate(input: AggregateQuery<User>): Promise<number | null | undefined>
		detail(id: User.ID): Promise<User>
		upsert(id: User.ID, input: User): Promise<User>
		replace(id: User.ID, input: User): Promise<User>
		modify(id: User.ID, input: Modification<User>): Promise<User>
		delete(id: User.ID): Promise<void>
		simplifiedModify(id: User.ID, input: Partial<User>): Promise<User>
		modifyWithDiff(id: User.ID, input: Modification<User>): Promise<EntryChange<User>>
	}
	readonly userAuth: {
		getSelf(): Promise<User>
		terminateCurrentSession(): Promise<void>
		logIn(input: Array<Proof>): Promise<IdAndAuthMethods<User.ID>>
		checkProofs(input: Array<Proof>): Promise<ProofsCheckResult<User.ID>>
		createSubSession(input: SubSessionRequest): Promise<string>
		authenticationRequirements(): Promise<AuthRequirements>
		logInWithLimitations(input: LogInRequest): Promise<IdAndAuthMethods<User.ID>>
		getTokenSimple(input: string): Promise<string>
		terminateSession(sessionId: Uuid): Promise<void>
		proveEmailOwnership(input: FinishProof): Promise<Proof>
		beginEmailOwnershipProof(input: string): Promise<string>
		list(input: Query<Session<User, User.ID>>): Promise<Array<Session<User, User.ID>>>
		insert(input: Session<User, User.ID>): Promise<Session<User, User.ID>>
		permissions(): Promise<ModelPermissions<Session<User, User.ID>>>
		queryPartial(input: QueryPartial<Session<User, User.ID>>): Promise<Array<Partial<Session<User, User.ID>>>>
		groupAggregate2(input: GroupAggregateQuery<Session<User, User.ID>>): Promise<Record<string, number | null | undefined>>
		groupAggregate(input: GroupAggregateQuery<Session<User, User.ID>>): Promise<Record<string, number | null | undefined>>
		query(input: Query<Session<User, User.ID>>): Promise<Array<Session<User, User.ID>>>
		count(input: Condition<Session<User, User.ID>>): Promise<number>
		groupCount(input: GroupCountQuery<Session<User, User.ID>>): Promise<Record<string, number>>
		insertBulk(input: Array<Session<User, User.ID>>): Promise<Array<Session<User, User.ID>>>
		bulkReplace(input: Array<Session<User, User.ID>>): Promise<Array<Session<User, User.ID>>>
		bulkModify(input: MassModification<Session<User, User.ID>>): Promise<number>
		groupCount2(input: GroupCountQuery<Session<User, User.ID>>): Promise<Record<string, number>>
		bulkDelete(input: Condition<Session<User, User.ID>>): Promise<number>
		aggregate(input: AggregateQuery<Session<User, User.ID>>): Promise<number | null | undefined>
		detail(id: Uuid): Promise<Session<User, User.ID>>
		upsert(id: Uuid, input: Session<User, User.ID>): Promise<Session<User, User.ID>>
		replace(id: Uuid, input: Session<User, User.ID>): Promise<Session<User, User.ID>>
		modify(id: Uuid, input: Modification<Session<User, User.ID>>): Promise<Session<User, User.ID>>
		delete(id: Uuid): Promise<void>
		simplifiedModify(id: Uuid, input: Partial<Session<User, User.ID>>): Promise<Session<User, User.ID>>
		modifyWithDiff(id: Uuid, input: Modification<Session<User, User.ID>>): Promise<EntryChange<Session<User, User.ID>>>
	}
	readonly game: {
		viewGame(input: ViewGame): Promise<GameView>
		setPlayerCount(input: SetPlayerCount): Promise<void>
		addScore(input: AddScore): Promise<AddedScore>
		createGame(input: CreateGame): Promise<Game>
		gameHistory(): Promise<Array<GameSummary>>
		removeScore(input: Score.ID): Promise<void>
		deleteGame(input: Game.ID): Promise<void>
		editScore(input: EditScore): Promise<void>
	}
	readonly meta: {
		getServerHealth(): Promise<ServerHealth>
		bulkRequest(input: Record<string, BulkRequest>): Promise<Record<string, BulkResponse>>
	}
}



export class LiveApi implements Api {
	public fetcher: Fetcher
	public constructor(fetcher: Fetcher) {
		this.fetcher = fetcher
	}


	readonly user: Api["user"] = {
		updateProfile: (input) => this.fetcher(`/users/update-profile`, "POST", input),
		list: (input) => this.fetcher(`/users`, "GET", input),
		insert: (input) => this.fetcher(`/users`, "POST", input),
		permissions: () => this.fetcher(`/users/_permissions_`, "GET", undefined),
		queryPartial: (input) => this.fetcher(`/users/query-partial`, "POST", input),
		groupAggregate2: (input) => this.fetcher(`/users/group-aggregate-2`, "POST", input),
		groupAggregate: (input) => this.fetcher(`/users/group-aggregate`, "POST", input),
		query: (input) => this.fetcher(`/users/query`, "POST", input),
		count: (input) => this.fetcher(`/users/count`, "POST", input),
		groupCount: (input) => this.fetcher(`/users/group-count`, "POST", input),
		insertBulk: (input) => this.fetcher(`/users/bulk`, "POST", input),
		bulkReplace: (input) => this.fetcher(`/users/bulk`, "PUT", input),
		bulkModify: (input) => this.fetcher(`/users/bulk`, "PATCH", input),
		groupCount2: (input) => this.fetcher(`/users/group-count-2`, "POST", input),
		bulkDelete: (input) => this.fetcher(`/users/bulk-delete`, "POST", input),
		aggregate: (input) => this.fetcher(`/users/aggregate`, "POST", input),
		detail: (id) => this.fetcher(`/users/${id}`, "GET", undefined),
		upsert: (id, input) => this.fetcher(`/users/${id}`, "POST", input),
		replace: (id, input) => this.fetcher(`/users/${id}`, "PUT", input),
		modify: (id, input) => this.fetcher(`/users/${id}`, "PATCH", input),
		delete: (id) => this.fetcher(`/users/${id}`, "DELETE", undefined),
		simplifiedModify: (id, input) => this.fetcher(`/users/${id}/simplified`, "PATCH", input),
		modifyWithDiff: (id, input) => this.fetcher(`/users/${id}/delta`, "PATCH", input),
	}
	readonly userAuth: Api["userAuth"] = {
		getSelf: () => this.fetcher(`/auth/session/self`, "GET", undefined),
		terminateCurrentSession: () => this.fetcher(`/auth/session/terminate`, "POST", undefined),
		logIn: (input) => this.fetcher(`/auth/session/login`, "POST", input),
		checkProofs: (input) => this.fetcher(`/auth/session/proofs-check`, "POST", input),
		createSubSession: (input) => this.fetcher(`/auth/session/sub-session`, "POST", input),
		authenticationRequirements: () => this.fetcher(`/auth/session/auth-requirements`, "GET", undefined),
		logInWithLimitations: (input) => this.fetcher(`/auth/session/login2`, "POST", input),
		getTokenSimple: (input) => this.fetcher(`/auth/session/token/simple`, "POST", input),
		terminateSession: (sessionId) => this.fetcher(`/auth/session/${sessionId}/terminate`, "POST", undefined),
		proveEmailOwnership: (input) => this.fetcher(`/auth/proof/email/prove`, "POST", input),
		beginEmailOwnershipProof: (input) => this.fetcher(`/auth/proof/email/start`, "POST", input),
		list: (input) => this.fetcher(`/auth/session/sessions`, "GET", input),
		insert: (input) => this.fetcher(`/auth/session/sessions`, "POST", input),
		permissions: () => this.fetcher(`/auth/session/sessions/_permissions_`, "GET", undefined),
		queryPartial: (input) => this.fetcher(`/auth/session/sessions/query-partial`, "POST", input),
		groupAggregate2: (input) => this.fetcher(`/auth/session/sessions/group-aggregate-2`, "POST", input),
		groupAggregate: (input) => this.fetcher(`/auth/session/sessions/group-aggregate`, "POST", input),
		query: (input) => this.fetcher(`/auth/session/sessions/query`, "POST", input),
		count: (input) => this.fetcher(`/auth/session/sessions/count`, "POST", input),
		groupCount: (input) => this.fetcher(`/auth/session/sessions/group-count`, "POST", input),
		insertBulk: (input) => this.fetcher(`/auth/session/sessions/bulk`, "POST", input),
		bulkReplace: (input) => this.fetcher(`/auth/session/sessions/bulk`, "PUT", input),
		bulkModify: (input) => this.fetcher(`/auth/session/sessions/bulk`, "PATCH", input),
		groupCount2: (input) => this.fetcher(`/auth/session/sessions/group-count-2`, "POST", input),
		bulkDelete: (input) => this.fetcher(`/auth/session/sessions/bulk-delete`, "POST", input),
		aggregate: (input) => this.fetcher(`/auth/session/sessions/aggregate`, "POST", input),
		detail: (id) => this.fetcher(`/auth/session/sessions/${id}`, "GET", undefined),
		upsert: (id, input) => this.fetcher(`/auth/session/sessions/${id}`, "POST", input),
		replace: (id, input) => this.fetcher(`/auth/session/sessions/${id}`, "PUT", input),
		modify: (id, input) => this.fetcher(`/auth/session/sessions/${id}`, "PATCH", input),
		delete: (id) => this.fetcher(`/auth/session/sessions/${id}`, "DELETE", undefined),
		simplifiedModify: (id, input) => this.fetcher(`/auth/session/sessions/${id}/simplified`, "PATCH", input),
		modifyWithDiff: (id, input) => this.fetcher(`/auth/session/sessions/${id}/delta`, "PATCH", input),
	}
	readonly game: Api["game"] = {
		viewGame: (input) => this.fetcher(`/game/view`, "POST", input),
		setPlayerCount: (input) => this.fetcher(`/game/set-player-count`, "POST", input),
		addScore: (input) => this.fetcher(`/game/add-score`, "POST", input),
		createGame: (input) => this.fetcher(`/game/create`, "POST", input),
		gameHistory: () => this.fetcher(`/game/history`, "POST", undefined),
		removeScore: (input) => this.fetcher(`/game/remove-score`, "POST", input),
		deleteGame: (input) => this.fetcher(`/game/delete`, "POST", input),
		editScore: (input) => this.fetcher(`/game/edit-score`, "POST", input),
	}
	readonly meta: Api["meta"] = {
		getServerHealth: () => this.fetcher(`/meta/health`, "GET", undefined),
		bulkRequest: (input) => this.fetcher(`/meta/bulk`, "POST", input),
	}
}
