pipeline {
    agent {
        label 'worker'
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

        stage('Upload to S3') {
            steps {
                withAWS(credentials: 'aws-access', region: 'us-west-2') {
                    dir('backend') {
                        sh 'aws s3 cp target/*.jar s3://sneha-jenkins/'
                    }
                }
            }
        }
    }
}