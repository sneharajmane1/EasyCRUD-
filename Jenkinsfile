pipeline {
    agent {
        label 'worker'
    }

    environment {
        ECR_REPO = 'public.ecr.aws/f9m3i3c8/backend-repo'
        AWS_REGION = 'us-west-2'
    }

    stages {

        stage('Checkout') {
            steps {
                git branch: 'main',
                    url: 'https://github.com/sneharajmane1/EasyCRUD-Project.git'
            }
        }

        stage('Build') {
            steps {
                dir('backend') {
                    sh 'mvn clean package'
                }
            }
        }

        stage('SonarQube Analysis') {
            steps {
                dir('backend') {
                    withSonarQubeEnv('SonarQube') {
                        sh '''
                            mvn sonar:sonar \
                            -Dsonar.projectKey=student-management
                        '''
                    }
                }
            }
        }

        stage('Quality Gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('Upload to S3') {
            steps {
                withAWS(
                    credentials: 'aws-access',
                    region: 'us-west-2'
                ) {
                    dir('backend') {
                        sh 'aws s3 cp target/*.jar s3://sneha-jenkins/'
                    }
                }
            }
        }

        stage('Docker Build') {
            steps {
                dir('backend') {
                    sh '''
                        docker build -t easycrud-backend:${BUILD_NUMBER} .
                        docker images
                    '''
                }
            }
        }

        stage('Push to ECR') {
            steps {
                withAWS(
                    credentials: 'aws-access',
                    region: 'us-west-2'
                ) {
                    sh '''
                        aws ecr-public get-login-password \
                        --region us-east-1 | \
                        docker login \
                        --username AWS \
                        --password-stdin public.ecr.aws

                        docker tag \
                        easycrud-backend:${BUILD_NUMBER} \
                        ${ECR_REPO}:${BUILD_NUMBER}

                        docker push \
                        ${ECR_REPO}:${BUILD_NUMBER}
                    '''
                }
            }
        }
    }
}