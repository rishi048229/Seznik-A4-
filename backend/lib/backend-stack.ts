import * as path from 'node:path';
import * as cdk from 'aws-cdk-lib';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpUserPoolAuthorizer } from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as cwActions from 'aws-cdk-lib/aws-cloudwatch-actions';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subs from 'aws-cdk-lib/aws-sns-subscriptions';
import type { Construct } from 'constructs';

export interface BackendProps extends cdk.StackProps {
  /** `prod` keeps data on stack deletion and turns deletion protection on; `dev` is throw-away. */
  stage: 'prod' | 'dev';
  /** Extra browser origins (https://...) allowed to call the API and to use the hosted-UI callback. */
  webOrigins: string[];
  /** Google sign-in is added only when both are given. The secret itself lives in Secrets Manager. */
  googleClientId?: string;
  googleSecretName?: string;
  /** Hosted-UI domain prefix; defaults to seznik-a4-<stage>-<account id>. */
  domainPrefix?: string;
  /** Email for the alarm notifications (optional). */
  alarmEmail?: string;
}

const LOCAL_WEB = ['http://localhost:5173', 'http://localhost:5180'];

export class BackendStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: BackendProps) {
    super(scope, id, props);
    const prod = props.stage === 'prod';
    const removal = prod ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY;
    const origins = [...new Set([...LOCAL_WEB, ...props.webOrigins])];

    // ---- Cognito ---------------------------------------------------------------------------
    const pool = new cognito.UserPool(this, 'Pool', {
      userPoolName: `seznik-a4-${props.stage}`,
      selfSignUpEnabled: true,
      signInAliases: { email: true, phone: true },
      signInCaseSensitive: false,
      autoVerify: { email: true, phone: true },
      standardAttributes: {
        email: { required: false, mutable: true },
        phoneNumber: { required: false, mutable: true },
      },
      passwordPolicy: { minLength: 10, requireLowercase: true, requireUppercase: true, requireDigits: true, requireSymbols: false, tempPasswordValidity: cdk.Duration.days(3) },
      accountRecovery: cognito.AccountRecovery.EMAIL_AND_PHONE_WITHOUT_MFA,
      mfa: cognito.Mfa.OFF,
      // Choice-based sign-in (USER_AUTH) with SMS one-time codes needs the Essentials feature plan.
      featurePlan: cognito.FeaturePlan.ESSENTIALS,
      signInPolicy: { allowedFirstAuthFactors: { password: true, smsOtp: true } },
      userVerification: {
        emailStyle: cognito.VerificationEmailStyle.CODE,
        emailSubject: 'Your Seznik A4 verification code',
        emailBody: 'Your Seznik A4 verification code is {####}',
        smsMessage: 'Your Seznik A4 code is {####}',
      },
      deletionProtection: prod,
      removalPolicy: removal,
    });

    const googleOn = Boolean(props.googleClientId && props.googleSecretName);
    let google: cognito.UserPoolIdentityProviderGoogle | undefined;
    if (googleOn) {
      google = new cognito.UserPoolIdentityProviderGoogle(this, 'Google', {
        userPool: pool,
        clientId: props.googleClientId!,
        clientSecretValue: cdk.SecretValue.secretsManager(props.googleSecretName!, { jsonField: 'clientSecret' }),
        scopes: ['openid', 'email', 'profile'],
        attributeMapping: {
          email: cognito.ProviderAttribute.GOOGLE_EMAIL,
          fullname: cognito.ProviderAttribute.GOOGLE_NAME,
        },
      });
    }

    const domain = pool.addDomain('HostedUi', {
      cognitoDomain: { domainPrefix: props.domainPrefix ?? `seznik-a4-${props.stage}-${cdk.Aws.ACCOUNT_ID}` },
    });

    const callbackUrls = ['a4app://auth', ...origins.map((o) => `${o}/auth/callback`), 'https://localhost:5173/auth/callback'];
    const logoutUrls = ['a4app://auth', ...origins.map((o) => `${o}/`)];
    const client = pool.addClient('App', {
      userPoolClientName: `seznik-a4-app-${props.stage}`,
      generateSecret: false, // public client: the apps are not able to keep a secret; PKCE protects the code flow
      authFlows: { userPassword: true, user: true },
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL, cognito.OAuthScope.PROFILE],
        callbackUrls: [...new Set(callbackUrls)],
        logoutUrls: [...new Set(logoutUrls)],
      },
      supportedIdentityProviders: [
        cognito.UserPoolClientIdentityProvider.COGNITO,
        ...(googleOn ? [cognito.UserPoolClientIdentityProvider.GOOGLE] : []),
      ],
      preventUserExistenceErrors: true,
      enableTokenRevocation: true,
      accessTokenValidity: cdk.Duration.hours(1),
      idTokenValidity: cdk.Duration.hours(1),
      refreshTokenValidity: cdk.Duration.days(90),
      authSessionValidity: cdk.Duration.minutes(5),
    });
    if (google) client.node.addDependency(google);

    // ---- DynamoDB (layout described in src/dynamo-repo.ts) -------------------------------------
    const table = new dynamodb.Table(this, 'Table', {
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      timeToLiveAttribute: 'ttl',
      deletionProtection: prod,
      removalPolicy: removal,
    });
    table.addLocalSecondaryIndex({
      indexName: 'bySeq',
      sortKey: { name: 'seq', type: dynamodb.AttributeType.NUMBER },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // ---- S3 ------------------------------------------------------------------------------------
    const bucket = new s3.Bucket(this, 'Blobs', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: false,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      lifecycleRules: [{ abortIncompleteMultipartUploadAfter: cdk.Duration.days(1) }],
      cors: [
        {
          allowedMethods: [s3.HttpMethods.PUT, s3.HttpMethods.GET, s3.HttpMethods.HEAD],
          allowedOrigins: origins,
          allowedHeaders: ['content-type', 'content-length', 'x-amz-checksum-sha256', 'x-amz-sdk-checksum-algorithm'],
          exposedHeaders: ['ETag'],
          maxAge: 3000,
        },
      ],
      removalPolicy: removal,
      autoDeleteObjects: !prod,
    });

    // ---- Lambda functions ------------------------------------------------------------------------
    const env = { TABLE_NAME: table.tableName, BUCKET_NAME: bucket.bucketName, USER_POOL_ID: pool.userPoolId };
    const makeFn = (name: string, file: string, timeout = 15) => {
      const logGroup = new logs.LogGroup(this, `${name}Logs`, { retention: logs.RetentionDays.ONE_MONTH, removalPolicy: cdk.RemovalPolicy.DESTROY });
      return new NodejsFunction(this, name, {
        entry: path.join(__dirname, '..', 'src', 'handlers', file),
        handler: 'handler',
        runtime: lambda.Runtime.NODEJS_22_X,
        architecture: lambda.Architecture.ARM_64,
        memorySize: 256,
        timeout: cdk.Duration.seconds(timeout),
        tracing: lambda.Tracing.DISABLED,
        logGroup,
        environment: env,
        depsLockFilePath: path.join(__dirname, '..', 'package-lock.json'),
        bundling: { minify: true, sourceMap: false, target: 'node22', externalModules: [] },
      });
    };
    const meFn = makeFn('MeFn', 'me.ts');
    const syncFn = makeFn('SyncFn', 'sync.ts');
    const blobsFn = makeFn('BlobsFn', 'blobs.ts');
    const exportFn = makeFn('ExportFn', 'export.ts');
    const accountFn = makeFn('AccountFn', 'account.ts', 60);

    // Only the DynamoDB actions each function really calls (src/dynamo-repo.ts). Transactions need no
    // extra action: they are authorised through the Put/Update permissions of what they touch.
    const allow = (fn: lambda.IFunction, actions: string[], index = false) =>
      fn.addToRolePolicy(new iam.PolicyStatement({ actions, resources: index ? [table.tableArn, `${table.tableArn}/index/bySeq`] : [table.tableArn] }));
    allow(meFn, ['dynamodb:GetItem', 'dynamodb:PutItem']);
    allow(syncFn, ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:UpdateItem', 'dynamodb:Query'], true);
    allow(blobsFn, ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:UpdateItem']);
    allow(exportFn, ['dynamodb:Query'], true);
    allow(accountFn, ['dynamodb:Query', 'dynamodb:BatchWriteItem', 'dynamodb:DeleteItem']);
    // Objects are namespaced `<user id>/...` and the code only ever builds keys from the token's sub.
    // Reading a missing object answers 403 without s3:ListBucket, which the code treats as "not there".
    blobsFn.addToRolePolicy(new iam.PolicyStatement({ actions: ['s3:PutObject', 's3:GetObject'], resources: [bucket.arnForObjects('*')] }));
    accountFn.addToRolePolicy(new iam.PolicyStatement({ actions: ['s3:DeleteObject'], resources: [bucket.arnForObjects('*')] }));
    accountFn.addToRolePolicy(new iam.PolicyStatement({ actions: ['s3:ListBucket'], resources: [bucket.bucketArn] }));
    accountFn.addToRolePolicy(new iam.PolicyStatement({ actions: ['cognito-idp:AdminDeleteUser'], resources: [pool.userPoolArn] }));

    // ---- HTTP API -----------------------------------------------------------------------------------
    const api = new apigwv2.HttpApi(this, 'Api', {
      apiName: `seznik-a4-${props.stage}`,
      createDefaultStage: false,
      corsPreflight: {
        allowOrigins: origins,
        allowMethods: [apigwv2.CorsHttpMethod.GET, apigwv2.CorsHttpMethod.POST, apigwv2.CorsHttpMethod.DELETE],
        allowHeaders: ['authorization', 'content-type'],
        maxAge: cdk.Duration.hours(1),
      },
      defaultAuthorizer: new HttpUserPoolAuthorizer('Jwt', pool, { userPoolClients: [client] }),
    });
    const route = (p: string, method: apigwv2.HttpMethod, fn: lambda.IFunction, name: string) =>
      api.addRoutes({ path: p, methods: [method], integration: new HttpLambdaIntegration(name, fn) });
    route('/v1/me', apigwv2.HttpMethod.GET, meFn, 'MeGet');
    route('/v1/me', apigwv2.HttpMethod.DELETE, accountFn, 'MeDelete');
    route('/v1/sync/pull', apigwv2.HttpMethod.POST, syncFn, 'Pull');
    route('/v1/sync/push', apigwv2.HttpMethod.POST, syncFn, 'Push');
    route('/v1/blobs/upload-url', apigwv2.HttpMethod.POST, blobsFn, 'BlobUp');
    route('/v1/blobs/download-url', apigwv2.HttpMethod.POST, blobsFn, 'BlobDown');
    route('/v1/export', apigwv2.HttpMethod.GET, exportFn, 'Export');

    const stage = new apigwv2.HttpStage(this, 'Stage', {
      httpApi: api,
      stageName: '$default',
      autoDeploy: true,
      throttle: { rateLimit: 50, burstLimit: 100 },
    });
    const accessLogs = new logs.LogGroup(this, 'AccessLogs', { retention: logs.RetentionDays.ONE_MONTH, removalPolicy: cdk.RemovalPolicy.DESTROY });
    // Deliberately no IP address, headers, query string or token in the access log.
    (stage.node.defaultChild as apigwv2.CfnStage).accessLogSettings = {
      destinationArn: accessLogs.logGroupArn,
      format: JSON.stringify({
        requestId: '$context.requestId',
        routeKey: '$context.routeKey',
        status: '$context.status',
        responseLength: '$context.responseLength',
        latencyMs: '$context.responseLatency',
        integrationError: '$context.integrationErrorMessage',
        authorizerError: '$context.authorizer.error',
      }),
    };

    // ---- Alarms ---------------------------------------------------------------------------------------
    const topic = new sns.Topic(this, 'Alarms', { enforceSSL: true });
    if (props.alarmEmail) topic.addSubscription(new subs.EmailSubscription(props.alarmEmail));
    const alarm5xx = new cloudwatch.Alarm(this, 'Api5xx', {
      alarmDescription: 'API returned several 5xx errors in 5 minutes',
      metric: api.metricServerError({ period: cdk.Duration.minutes(5), statistic: 'Sum' }),
      threshold: 5,
      evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    const alarmThrottle = new cloudwatch.Alarm(this, 'SyncThrottles', {
      alarmDescription: 'The sync Lambda was throttled (concurrency limit)',
      metric: syncFn.metricThrottles({ period: cdk.Duration.minutes(5), statistic: 'Sum' }),
      threshold: 1,
      evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });
    for (const a of [alarm5xx, alarmThrottle]) a.addAlarmAction(new cwActions.SnsAction(topic));

    // ---- Outputs: copy these into the apps (see README.md) ---------------------------------------------------
    new cdk.CfnOutput(this, 'ApiUrl', { value: api.apiEndpoint, description: 'EXPO_PUBLIC_SYNC_API_URL / VITE_SYNC_API_URL' });
    new cdk.CfnOutput(this, 'Region', { value: this.region, description: 'EXPO_PUBLIC_COGNITO_REGION / VITE_COGNITO_REGION' });
    new cdk.CfnOutput(this, 'UserPoolId', { value: pool.userPoolId, description: 'EXPO_PUBLIC_COGNITO_USER_POOL_ID / VITE_COGNITO_USER_POOL_ID' });
    new cdk.CfnOutput(this, 'UserPoolClientId', { value: client.userPoolClientId, description: 'EXPO_PUBLIC_COGNITO_CLIENT_ID / VITE_COGNITO_CLIENT_ID' });
    new cdk.CfnOutput(this, 'HostedUiDomain', {
      value: cdk.Fn.join('.', [domain.domainName, 'auth', this.region, 'amazoncognito.com']),
      description: 'EXPO_PUBLIC_COGNITO_DOMAIN / VITE_COGNITO_DOMAIN (hosted UI host, used for Google)',
    });
    new cdk.CfnOutput(this, 'TableName', { value: table.tableName });
    new cdk.CfnOutput(this, 'BucketName', { value: bucket.bucketName });
  }
}
